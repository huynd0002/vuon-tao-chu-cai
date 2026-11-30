import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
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

const TEACHER_SESSION_KEY = 'vuon_tao_supabase_teacher_v1';
const LOCAL_CACHE_PREFIX = 'vuon_tao_supa_room_v1_';

/**
 * SupabaseAdapter hỗ trợ song song:
 * 1. Bảng Postgres `vuon_tao_rooms` (nếu đã chạy file SQL).
 * 2. Supabase Realtime Broadcast + Presence (hoạt động NGAY LẬP TỨC chỉ với URL + Anon Key mà không bắt buộc phải chạy SQL!).
 */
export class SupabaseAdapter implements GameSyncAdapter {
  readonly mode = 'supabase' as const;
  private supabase: SupabaseClient;
  private activeChannels = new Map<string, RealtimeChannel>();
  private memoryRooms = new Map<string, RoomState>();

  constructor(supabaseUrl: string, supabaseAnonKey: string) {
    this.supabase = createClient(supabaseUrl, supabaseAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 30,
        },
      },
    });
  }

  private cacheRoom(rawRoom: RoomState): RoomState {
    const room = sanitizeRoomStateLetters(rawRoom);
    this.memoryRooms.set(room.roomCode, room);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(LOCAL_CACHE_PREFIX + room.roomCode, JSON.stringify(room));
      } catch {
        // ignore
      }
    }
    return room;
  }

  private loadCachedRoom(roomCode: string): RoomState | null {
    const key = roomCode.trim().toUpperCase();
    if (this.memoryRooms.has(key)) {
      return this.memoryRooms.get(key)!;
    }
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(LOCAL_CACHE_PREFIX + key);
      if (!raw) return null;
      const room = sanitizeRoomStateLetters(JSON.parse(raw) as RoomState);
      this.memoryRooms.set(key, room);
      return room;
    } catch {
      return null;
    }
  }

  private broadcastRoomState(room: RoomState): void {
    const ch = this.activeChannels.get(room.roomCode);
    if (ch) {
      ch.send({
        type: 'broadcast',
        event: 'room_state',
        payload: { room },
      }).catch(() => {});
    }
  }

  async authenticateTeacher(creds: TeacherAuthCredentials): Promise<TeacherAuthResult> {
    if (creds.email && creds.password) {
      const { data, error } = await this.supabase.auth.signInWithPassword({
        email: creds.email.trim(),
        password: creds.password,
      });
      if (error || !data.user) {
        return { ok: false, error: error?.message || 'Đăng nhập Supabase thất bại.' };
      }
      const session = {
        teacherId: data.user.id,
        teacherName: data.user.email || 'Cô Giáo',
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify(session));
      }
      return { ok: true, ...session };
    }

    const expectedPin = import.meta.env.VITE_TEACHER_PIN || '1234';
    if ((creds.pin || '').trim() === expectedPin) {
      const session = { teacherId: 'teacher_pin', teacherName: 'Cô Giáo' };
      if (typeof window !== 'undefined') {
        localStorage.setItem(TEACHER_SESSION_KEY, JSON.stringify(session));
      }
      return { ok: true, ...session };
    }

    return { ok: false, error: 'Thông tin xác thực giáo viên chưa đúng.' };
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
    await this.supabase.auth.signOut().catch(() => {});
  }

  private async saveRoomToDb(rawRoom: RoomState): Promise<RoomState> {
    const room = this.cacheRoom(rawRoom);
    this.broadcastRoomState(room);

    try {
      await this.supabase.from('vuon_tao_rooms').upsert(
        {
          room_code: room.roomCode,
          teacher_owner_id: room.teacherOwnerId,
          status: room.status,
          round_id: room.roundId,
          state: room,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'room_code' }
      );
    } catch {
      // Nếu chưa tạo bảng SQL, Realtime Broadcast vẫn đồng bộ bình thường giữa các máy
    }
    return room;
  }

  async createRoom(teacherId: string): Promise<RoomState> {
    const code = String(Math.floor(2000 + Math.random() * 7000));
    const room = createRoomState(code, teacherId);
    return this.saveRoomToDb(room);
  }

  async getRoom(roomCode: string): Promise<RoomState | null> {
    const cleanCode = roomCode.trim().toUpperCase();
    try {
      const { data, error } = await this.supabase
        .from('vuon_tao_rooms')
        .select('state')
        .eq('room_code', cleanCode)
        .maybeSingle();

      if (!error && data?.state) {
        return this.cacheRoom(data.state as RoomState);
      }
    } catch {
      // fallback to memory/broadcast cache
    }
    return this.loadCachedRoom(cleanCode);
  }

  async claimTeam(
    roomCode: string,
    teamId: TeamId,
    sessionSecret: string,
    deviceLabel?: string
  ): Promise<ClaimTeamResult> {
    const current = await this.getRoom(roomCode);
    if (!current) {
      return {
        ok: false,
        errorCode: 'INVALID_TEAM',
        message: 'Không tìm thấy mã phòng.',
        room: createRoomState(roomCode),
      };
    }
    const result = claimTeam(current, { teamId, sessionSecret, deviceLabel });
    if (result.ok) {
      await this.saveRoomToDb(result.room);
    }
    return result;
  }

  async markTeamReady(
    roomCode: string,
    teamId: TeamId,
    sessionSecret: string,
    ready = true
  ): Promise<{ ok: boolean; room: RoomState | null }> {
    const current = await this.getRoom(roomCode);
    if (!current) return { ok: false, room: null };
    const result = markTeamReady(current, teamId, sessionSecret, ready);
    if (result.ok) {
      await this.saveRoomToDb(result.room);
    }
    return result;
  }

  private async mutateRoom(
    roomCode: string,
    updater: (room: RoomState) => RoomState
  ): Promise<RoomState | null> {
    const current = await this.getRoom(roomCode);
    if (!current) return null;
    const updated = updater(current);
    return this.saveRoomToDb(updated);
  }

  async releaseTeam(roomCode: string, teamId: TeamId): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => releaseTeam(r, teamId));
  }

  async enterStage(roomCode: string): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => enterStage(r));
  }

  async startCountdown(roomCode: string): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => startCountdown(r));
  }

  async startPlaying(roomCode: string): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => startPlaying(r));
  }

  async pauseRoom(roomCode: string): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => pauseRoom(r));
  }

  async resumeRoom(roomCode: string): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => resumeRoom(r));
  }

  async resetRound(
    roomCode: string,
    startImmediately = false,
    resetTeamClaims = false
  ): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) =>
      resetRound(r, startImmediately, Date.now(), resetTeamClaims)
    );
  }

  async endRoom(roomCode: string): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => endRoom(r));
  }

  async setRoomOptions(roomCode: string, options: Partial<RoomOptions>): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => setRoomOptions(r, options));
  }

  async sendTeacherHeartbeat(roomCode: string): Promise<RoomState | null> {
    return this.mutateRoom(roomCode, (r) => recordTeacherHeartbeat(r));
  }

  async harvestApple(input: {
    roomCode: string;
    requestId: string;
    roundId: string;
    teamId: TeamId;
    sessionSecret: string;
    appleId: string;
  }): Promise<HarvestAppleResult> {
    const current = await this.getRoom(input.roomCode);
    if (!current) {
      return {
        ok: false,
        errorCode: 'ROOM_NOT_PLAYING',
        message: 'Không tìm thấy phòng chơi.',
        room: createRoomState(input.roomCode),
      };
    }
    const result = harvestApple(current, input);
    if (result.ok && !result.idempotentReplay) {
      await this.saveRoomToDb(result.room);
    }
    return result;
  }

  subscribeRoom(
    roomCode: string,
    onRoomUpdate: RoomStateListener,
    onConnectionChange?: ConnectionStateListener
  ): () => void {
    const cleanCode = roomCode.trim().toUpperCase();
    const channel = this.supabase
      .channel(`room:${cleanCode}`, {
        config: {
          broadcast: { self: false },
        },
      })
      .on('broadcast', { event: 'room_state' }, (payload: any) => {
        if (payload?.payload?.room) {
          const room = this.cacheRoom(payload.payload.room as RoomState);
          onRoomUpdate(room);
        }
      })
      .on('broadcast', { event: 'request_snapshot' }, () => {
        const snapshot = this.loadCachedRoom(cleanCode);
        if (snapshot) {
          this.broadcastRoomState(snapshot);
        }
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vuon_tao_rooms',
          filter: `room_code=eq.${cleanCode}`,
        },
        (payload: any) => {
          if (payload.new?.state) {
            const room = this.cacheRoom(payload.new.state as RoomState);
            onRoomUpdate(room);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          this.activeChannels.set(cleanCode, channel);
          onConnectionChange?.('connected');
          // Xin snapshot từ máy cô hoặc đọc từ DB
          channel
            .send({
              type: 'broadcast',
              event: 'request_snapshot',
              payload: { roomCode: cleanCode },
            })
            .catch(() => {});
          this.getRoom(cleanCode).then((snapshot) => {
            if (snapshot) onRoomUpdate(snapshot);
          });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onConnectionChange?.('reconnecting');
        }
      });

    // Tự động chuyển từ countdown sang playing khi hết 3..2..1
    const timer = setInterval(() => {
      const current = this.loadCachedRoom(cleanCode);
      if (
        current &&
        current.status === 'countdown' &&
        current.countdownEndsAt &&
        Date.now() >= current.countdownEndsAt
      ) {
        const playing = startPlaying(current);
        this.saveRoomToDb(playing).then(onRoomUpdate);
      }
    }, 400);

    return () => {
      clearInterval(timer);
      this.activeChannels.delete(cleanCode);
      this.supabase.removeChannel(channel);
    };
  }
}
