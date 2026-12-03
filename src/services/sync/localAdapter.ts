import {
  ClaimTeamResult,
  HarvestAppleResult,
  RoomOptions,
  RoomState,
  TeamId,
} from '../../types/game';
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
} from '../../core/gameEngine';
import {
  ConnectionStateListener,
  GameSyncAdapter,
  RoomStateListener,
  TeacherAuthCredentials,
  TeacherAuthResult,
} from './types';

const TEACHER_SESSION_KEY = 'vuon_tao_teacher_session_v1';
const LOCAL_ROOM_PREFIX = 'vuon_tao_room_v1_';
const BROADCAST_CHANNEL_NAME = 'vuon_tao_broadcast_v1';

export class LocalServerAdapter implements GameSyncAdapter {
  readonly mode = 'local-server' as const;
  private broadcastChannel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    }
  }

  private isFileProtocol(): boolean {
    return typeof window !== 'undefined' && window.location.protocol === 'file:';
  }

  private saveFallbackRoom(rawRoom: RoomState): RoomState {
    const room = sanitizeRoomStateLetters(rawRoom);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(LOCAL_ROOM_PREFIX + room.roomCode, JSON.stringify(room));
      } catch {
        // ignore storage quota errors
      }
      this.broadcastChannel?.postMessage({ type: 'room_state', room });
    }
    return room;
  }

  private loadFallbackRoom(roomCode: string): RoomState | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(LOCAL_ROOM_PREFIX + roomCode.trim().toUpperCase());
      if (!raw) return null;
      const room = sanitizeRoomStateLetters(JSON.parse(raw) as RoomState);
      if (
        room.status === 'countdown' &&
        room.countdownEndsAt &&
        Date.now() >= room.countdownEndsAt
      ) {
        const playing = startPlaying(room);
        return this.saveFallbackRoom(playing);
      }
      return room;
    } catch {
      return null;
    }
  }

  async authenticateTeacher(creds: TeacherAuthCredentials): Promise<TeacherAuthResult> {
    const pin = (creds.pin || '').trim();
    if (!this.isFileProtocol()) {
      try {
        const res = await fetch('/api/rooms/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin }),
        });
        const data = await res.json();
        if (data.ok) {
          const session = {
            teacherId: data.teacherId || 'teacher_local',
            teacherName: data.teacherName || 'Cô Giáo',
          };
          if (typeof window !== 'undefined') {
            localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify(session));
          }
          return { ok: true, ...session };
        }
        return { ok: false, error: data.error || 'Mã PIN không đúng.' };
      } catch {
        // Fallback xuống kiểm tra PIN cục bộ bên dưới
      }
    }

    const expectedPin = import.meta.env.VITE_TEACHER_PIN || '1234';
    if (pin === expectedPin) {
      const session = { teacherId: 'teacher_local', teacherName: 'Cô Giáo' };
      if (typeof window !== 'undefined') {
        localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify(session));
      }
      return { ok: true, ...session };
    }
    return { ok: false, error: 'Mã PIN giáo viên chưa đúng (mặc định: 1234).' };
  }

  getSavedTeacherSession(): { teacherId: string; teacherName: string } | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(TEACHER_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async logoutTeacher(): Promise<void> {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TEACHER_SESSION_KEY);
    }
  }

  async createRoom(teacherId: string): Promise<RoomState> {
    if (!this.isFileProtocol()) {
      try {
        const res = await fetch('/api/rooms/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teacherId }),
        });
        const data = await res.json();
        if (data.ok && data.room) {
          return this.saveFallbackRoom(data.room);
        }
      } catch {
        // Fallback local
      }
    }
    const code = String(Math.floor(2000 + Math.random() * 7000));
    const room = createRoomState(code, teacherId);
    return this.saveFallbackRoom(room);
  }

  async getRoom(roomCode: string): Promise<RoomState | null> {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!this.isFileProtocol()) {
      try {
        const res = await fetch(`/api/rooms/get/${encodeURIComponent(cleanCode)}`);
        const data = await res.json();
        if (data.ok && data.room) {
          return this.saveFallbackRoom(data.room);
        }
        // Khi đang kết nối server thực tế và server báo phòng không tồn tại, không dùng phòng cũ đã chết trong localStorage
        return null;
      } catch {
        return this.loadFallbackRoom(cleanCode);
      }
    }
    return this.loadFallbackRoom(cleanCode);
  }

  async claimTeam(
    roomCode: string,
    teamId: TeamId,
    sessionSecret: string,
    deviceLabel?: string
  ): Promise<ClaimTeamResult> {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!this.isFileProtocol()) {
      try {
        const res = await fetch('/api/rooms/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomCode: cleanCode,
            teamId,
            sessionSecret,
            deviceLabel,
          }),
        });
        const data = (await res.json()) as ClaimTeamResult;
        if (data.room) {
          this.saveFallbackRoom(data.room);
        }
        return data;
      } catch {
        // Fallback local
      }
    }

    const fallback = this.loadFallbackRoom(cleanCode);
    if (!fallback) {
      return {
        ok: false,
        errorCode: 'INVALID_TEAM',
        message: 'Không tìm thấy phòng chơi.',
        room: createRoomState(cleanCode),
      };
    }
    const result = claimTeam(fallback, { teamId, sessionSecret, deviceLabel });
    if (result.ok) {
      this.saveFallbackRoom(result.room);
    }
    return result;
  }

  async markTeamReady(
    roomCode: string,
    teamId: TeamId,
    sessionSecret: string,
    ready = true
  ): Promise<{ ok: boolean; room: RoomState | null }> {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!this.isFileProtocol()) {
      try {
        const res = await fetch('/api/rooms/ready', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomCode: cleanCode, teamId, sessionSecret, ready }),
        });
        const data = await res.json();
        if (data.room) {
          this.saveFallbackRoom(data.room);
        }
        return data;
      } catch {
        // Fallback local
      }
    }
    const fallback = this.loadFallbackRoom(cleanCode);
    if (!fallback) return { ok: false, room: null };
    const res = markTeamReady(fallback, teamId, sessionSecret, ready);
    if (res.ok) this.saveFallbackRoom(res.room);
    return res;
  }

  private async sendControl(
    roomCode: string,
    action: string,
    extra: Record<string, any> = {},
    fallbackUpdater?: (room: RoomState) => RoomState
  ): Promise<RoomState | null> {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!this.isFileProtocol()) {
      try {
        const res = await fetch('/api/rooms/control', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomCode: cleanCode, action, ...extra }),
        });
        const data = await res.json();
        if (data.room) {
          return this.saveFallbackRoom(data.room);
        }
        return null;
      } catch {
        // Fallback local
      }
    }
    const fallback = this.loadFallbackRoom(cleanCode);
    if (!fallback || !fallbackUpdater) return fallback;
    const updated = fallbackUpdater(fallback);
    return this.saveFallbackRoom(updated);
  }

  async releaseTeam(roomCode: string, teamId: TeamId): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'release_team', { teamId }, (r) =>
      releaseTeam(r, teamId)
    );
  }

  async enterStage(roomCode: string): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'enter_stage', {}, (r) => enterStage(r));
  }

  async startCountdown(roomCode: string): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'start_countdown', {}, (r) => startCountdown(r));
  }

  async startPlaying(roomCode: string): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'start_playing', {}, (r) => startPlaying(r));
  }

  async pauseRoom(roomCode: string): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'pause', {}, (r) => pauseRoom(r));
  }

  async resumeRoom(roomCode: string): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'resume', {}, (r) => resumeRoom(r));
  }

  async resetRound(
    roomCode: string,
    startImmediately = false,
    resetTeamClaims = false
  ): Promise<RoomState | null> {
    return this.sendControl(
      roomCode,
      'reset_round',
      { startImmediately, resetTeamClaims },
      (r) => resetRound(r, startImmediately, Date.now(), resetTeamClaims)
    );
  }

  async endRoom(roomCode: string): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'end', {}, (r) => endRoom(r));
  }

  async setRoomOptions(roomCode: string, options: Partial<RoomOptions>): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'set_options', { options }, (r) =>
      setRoomOptions(r, options)
    );
  }

  async sendTeacherHeartbeat(roomCode: string): Promise<RoomState | null> {
    return this.sendControl(roomCode, 'heartbeat', {}, (r) => recordTeacherHeartbeat(r));
  }

  async harvestApple(input: {
    roomCode: string;
    requestId: string;
    roundId: string;
    teamId: TeamId;
    sessionSecret: string;
    appleId: string;
  }): Promise<HarvestAppleResult> {
    const cleanCode = input.roomCode.trim().toUpperCase();
    if (!this.isFileProtocol()) {
      try {
        const res = await fetch('/api/rooms/harvest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...input, roomCode: cleanCode }),
        });
        const data = (await res.json()) as HarvestAppleResult;
        if (data.room) {
          this.saveFallbackRoom(data.room);
        }
        return data;
      } catch {
        // Fallback local
      }
    }
    const fallback = this.loadFallbackRoom(cleanCode);
    if (!fallback) {
      return {
        ok: false,
        errorCode: 'ROOM_NOT_PLAYING',
        message: 'Mất kết nối tới phòng chơi.',
        room: createRoomState(cleanCode),
      };
    }
    const res = harvestApple(fallback, input);
    if (res.ok) {
      this.saveFallbackRoom(res.room);
    }
    return res;
  }

  subscribeRoom(
    roomCode: string,
    onRoomUpdate: RoomStateListener,
    onConnectionChange?: ConnectionStateListener
  ): () => void {
    const cleanCode = roomCode.trim().toUpperCase();
    let disposed = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connectWs = () => {
      if (disposed || typeof window === 'undefined') return;
      if (this.isFileProtocol()) {
        onConnectionChange?.('connected');
        const snapshot = this.loadFallbackRoom(cleanCode);
        if (snapshot) onRoomUpdate(snapshot);
        return;
      }
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/rooms?roomCode=${encodeURIComponent(
          cleanCode
        )}`;
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          if (disposed) return;
          onConnectionChange?.('connected');
          this.getRoom(cleanCode).then((snapshot) => {
            if (!disposed && snapshot) {
              onRoomUpdate(snapshot);
            }
          });
        };

        ws.onmessage = (evt) => {
          if (disposed) return;
          try {
            const payload = JSON.parse(evt.data);
            if (payload.type === 'room_state' && payload.room) {
              const incoming = sanitizeRoomStateLetters(payload.room as RoomState);
              onRoomUpdate(incoming);
            }
          } catch {
            // ignore malformed frame
          }
        };

        ws.onclose = () => {
          if (disposed || this.isFileProtocol()) return;
          reconnectTimer = setTimeout(connectWs, 1500);
        };

        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        if (!this.isFileProtocol()) {
          reconnectTimer = setTimeout(connectWs, 2000);
        }
      }
    };

    connectWs();

    const fallbackCountdownTimer = setInterval(() => {
      if (disposed) return;
      if (this.isFileProtocol()) {
        const snapshot = this.loadFallbackRoom(cleanCode);
        if (snapshot) {
          onRoomUpdate(snapshot);
        }
      } else if (!ws || ws.readyState !== WebSocket.OPEN) {
        this.getRoom(cleanCode).then((snapshot) => {
          if (!disposed && snapshot) {
            onRoomUpdate(snapshot);
          }
        });
      }
    }, 650);

    const handleBroadcast = (evt: MessageEvent) => {
      if (disposed) return;
      if (evt.data?.type === 'room_state' && evt.data?.room?.roomCode === cleanCode) {
        onRoomUpdate(evt.data.room);
      }
    };

    const handleStorage = (evt: StorageEvent) => {
      if (disposed) return;
      if (evt.key === LOCAL_ROOM_PREFIX + cleanCode && evt.newValue) {
        try {
          onRoomUpdate(JSON.parse(evt.newValue));
        } catch {
          // ignore
        }
      }
    };

    this.broadcastChannel?.addEventListener('message', handleBroadcast);
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', handleStorage);
    }

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(fallbackCountdownTimer);
      ws?.close();
      this.broadcastChannel?.removeEventListener('message', handleBroadcast);
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorage);
      }
    };
  }
}
