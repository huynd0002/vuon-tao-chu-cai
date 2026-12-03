import type { IncomingMessage, ServerResponse } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import {
  claimTeam,
  createRoomState,
  endRoom,
  enterStage,
  harvestApple,
  markTeamReady,
  pauseRoom,
  recordTeacherHeartbeat,
  releaseTeam,
  resetRound,
  resumeRoom,
  sanitizeRoomStateLetters,
  setRoomOptions,
  startCountdown,
  startPlaying,
  checkTeacherHeartbeatTimeout,
} from '../src/core/gameEngine';
import { RoomState } from '../src/types/game';
import { COUNTDOWN_DURATION_MS } from '../src/core/constants';

export class InMemoryRoomStore {
  private rooms = new Map<string, RoomState>();
  private listeners = new Map<string, Set<(room: RoomState) => void>>();

  generateUniqueCode(): string {
    const digits = '23456789';
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += digits[Math.floor(Math.random() * digits.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  createRoom(teacherId: string, preferredCode?: string): RoomState {
    const code = preferredCode?.trim().toUpperCase() || this.generateUniqueCode();
    const room = createRoomState(code, teacherId);
    this.rooms.set(code, room);
    this.notify(code, room);
    return room;
  }

  getRoom(roomCode: string): RoomState | null {
    const key = roomCode.trim().toUpperCase();
    const rawRoom = this.rooms.get(key) ?? null;
    if (!rawRoom) return null;

    const room = sanitizeRoomStateLetters(rawRoom);
    if (room !== rawRoom) {
      this.rooms.set(key, room);
    }

    // Tự động chuyển từ countdown sang playing nếu đã hết thời gian đếm ngược
    const now = Date.now();
    if (room.status === 'countdown' && room.countdownEndsAt && now >= room.countdownEndsAt) {
      const playing = startPlaying(room, now);
      this.rooms.set(key, playing);
      this.notify(key, playing);
      return playing;
    }

    // Kiểm tra timeout heartbeat của cô
    const checked = checkTeacherHeartbeatTimeout(room, now);
    if (checked !== room) {
      this.rooms.set(key, checked);
      this.notify(key, checked);
      return checked;
    }

    return room;
  }

  updateRoom(roomCode: string, updater: (room: RoomState) => RoomState): RoomState | null {
    const current = this.getRoom(roomCode);
    if (!current) return null;
    const key = current.roomCode;
    const next = updater(current);
    this.rooms.set(key, next);
    this.notify(key, next);
    return next;
  }

  setRoom(room: RoomState): RoomState {
    const key = room.roomCode;
    this.rooms.set(key, room);
    this.notify(key, room);
    return room;
  }

  subscribe(roomCode: string, cb: (room: RoomState) => void): () => void {
    const key = roomCode.trim().toUpperCase();
    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }
    this.listeners.get(key)!.add(cb);
    return () => {
      this.listeners.get(key)?.delete(cb);
    };
  }

  tickTimers(): void {
    const now = Date.now();
    for (const [key, room] of this.rooms.entries()) {
      if (room.status === 'countdown' && room.countdownEndsAt && now >= room.countdownEndsAt) {
        const next = startPlaying(room, now);
        this.rooms.set(key, next);
        this.notify(key, next);
      } else if (room.status === 'playing') {
        const checked = checkTeacherHeartbeatTimeout(room, now);
        if (checked !== room) {
          this.rooms.set(key, checked);
          this.notify(key, checked);
        }
      }
    }
  }

  private notify(roomCode: string, room: RoomState): void {
    const subs = this.listeners.get(roomCode);
    if (!subs) return;
    for (const cb of subs) {
      cb(room);
    }
  }
}

export const globalRoomStore = new InMemoryRoomStore();

function readJsonBody(req: IncomingMessage): Promise<Record<string, any>> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function createApiMiddleware(store: InMemoryRoomStore = globalRoomStore) {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url || '';
    if (!url.startsWith('/api/rooms')) {
      next();
      return;
    }

    try {
      const parsedUrl = new URL(url, 'http://localhost');
      const pathname = parsedUrl.pathname;

      if (req.method === 'POST' && pathname === '/api/rooms/auth') {
        const body = await readJsonBody(req);
        const expectedPin = process.env.VITE_TEACHER_PIN || '1234';
        const pin = String(body.pin || '').trim();
        if (pin === expectedPin) {
          sendJson(res, 200, {
            ok: true,
            teacherId: 'teacher_local',
            teacherName: 'Cô Giáo',
          });
        } else {
          sendJson(res, 401, {
            ok: false,
            error: 'Mã PIN giáo viên chưa đúng (mặc định: 1234).',
          });
        }
        return;
      }

      if (req.method === 'POST' && pathname === '/api/rooms/create') {
        const body = await readJsonBody(req);
        const room = store.createRoom(body.teacherId || 'teacher_local', body.roomCode);
        sendJson(res, 200, { ok: true, room });
        return;
      }

      if (req.method === 'GET' && pathname.startsWith('/api/rooms/get/')) {
        const code = pathname.replace('/api/rooms/get/', '').trim();
        const room = store.getRoom(code);
        sendJson(res, 200, { ok: Boolean(room), room });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/rooms/claim') {
        const body = await readJsonBody(req);
        const room = store.getRoom(String(body.roomCode || ''));
        if (!room) {
          sendJson(res, 404, { ok: false, errorCode: 'ROOM_NOT_FOUND', message: 'Không tìm thấy mã phòng.' });
          return;
        }
        const result = claimTeam(room, {
          teamId: body.teamId,
          sessionSecret: body.sessionSecret,
          deviceLabel: body.deviceLabel,
        });
        if (result.ok) {
          store.setRoom(result.room);
        }
        sendJson(res, 200, result);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/rooms/ready') {
        const body = await readJsonBody(req);
        const room = store.getRoom(String(body.roomCode || ''));
        if (!room) {
          sendJson(res, 404, { ok: false, room: null });
          return;
        }
        const result = markTeamReady(
          room,
          body.teamId,
          body.sessionSecret,
          body.ready ?? true
        );
        if (result.ok) {
          store.setRoom(result.room);
        }
        sendJson(res, 200, result);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/rooms/harvest') {
        const body = await readJsonBody(req);
        const room = store.getRoom(String(body.roomCode || ''));
        if (!room) {
          sendJson(res, 404, { ok: false, errorCode: 'ROOM_NOT_PLAYING', room: null });
          return;
        }
        const result = harvestApple(room, {
          requestId: body.requestId,
          roundId: body.roundId,
          teamId: body.teamId,
          sessionSecret: body.sessionSecret,
          appleId: body.appleId,
        });
        if (result.ok && !result.idempotentReplay) {
          store.setRoom(result.room);
        }
        sendJson(res, 200, result);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/rooms/control') {
        const body = await readJsonBody(req);
        const roomCode = String(body.roomCode || '').trim().toUpperCase();
        const action = String(body.action || '');

        // Nếu server vừa khởi động lại và phòng không còn trong RAM khi cô bấm Reset, tự tạo lại phòng mới cùng mã phòng đó
        if (action === 'reset_round' && roomCode && !store.getRoom(roomCode)) {
          const recreated = store.createRoom('teacher_local', roomCode);
          sendJson(res, 200, { ok: true, room: recreated });
          return;
        }

        const updated = store.updateRoom(roomCode, (room) => {
          switch (action) {
            case 'enter_stage':
              return enterStage(room);
            case 'start_countdown':
              return startCountdown(room, COUNTDOWN_DURATION_MS);
            case 'start_playing':
              return startPlaying(room);
            case 'pause':
              return pauseRoom(room);
            case 'resume':
              return resumeRoom(room);
            case 'reset_round':
              return resetRound(
                room,
                Boolean(body.startImmediately),
                Date.now(),
                Boolean(body.resetTeamClaims)
              );
            case 'end':
              return endRoom(room);
            case 'release_team':
              return releaseTeam(room, body.teamId);
            case 'set_options':
              return setRoomOptions(room, body.options || {});
            case 'heartbeat':
              return recordTeacherHeartbeat(room);
            default:
              return room;
          }
        });
        sendJson(res, 200, { ok: Boolean(updated), room: updated });
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
    } catch (err: any) {
      sendJson(res, 500, { ok: false, error: err?.message || 'Internal Server Error' });
    }
  };
}

export function attachRoomWebSocketServer(httpServer: any, store: InMemoryRoomStore = globalRoomStore) {
  const wss = new WebSocketServer({ noServer: true });

  const timer = setInterval(() => {
    store.tickTimers();
  }, 500);

  // Giữ kết nối WebSocket luôn thông suốt (ping 25s) tránh bị proxy Render ngắt kết nối ngầm
  const wsPingTimer = setInterval(() => {
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25000);

  httpServer.on('close', () => {
    clearInterval(timer);
    clearInterval(wsPingTimer);
  });

  httpServer.on('upgrade', (request: IncomingMessage, socket: any, head: Buffer) => {
    const url = request.url || '';
    if (!url.startsWith('/ws/rooms')) {
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws: WebSocket, request: IncomingMessage) => {
    const parsed = new URL(request.url || '/ws/rooms', 'http://localhost');
    const roomCode = (parsed.searchParams.get('roomCode') || '').trim().toUpperCase();

    if (!roomCode) {
      ws.close();
      return;
    }

    const initial = store.getRoom(roomCode);
    if (initial && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room_state', room: initial }));
    }

    const unsubscribe = store.subscribe(roomCode, (updatedRoom) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'room_state', room: updatedRoom }));
      }
    });

    ws.on('close', () => {
      unsubscribe();
    });
  });
}
