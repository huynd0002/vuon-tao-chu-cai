import {
  ClaimTeamResult,
  HarvestAppleResult,
  RoomOptions,
  RoomState,
  TeamId,
} from '../../types/game';

export type SyncBackendMode = 'local-server' | 'supabase';

export type ConnectionState = 'connected' | 'reconnecting' | 'offline';

export interface TeacherAuthCredentials {
  pin?: string;
  email?: string;
  password?: string;
}

export interface TeacherAuthResult {
  ok: boolean;
  teacherId?: string;
  teacherName?: string;
  error?: string;
}

export type RoomStateListener = (room: RoomState) => void;
export type ConnectionStateListener = (state: ConnectionState) => void;

export interface GameSyncAdapter {
  readonly mode: SyncBackendMode;

  authenticateTeacher(creds: TeacherAuthCredentials): Promise<TeacherAuthResult>;
  getSavedTeacherSession(): { teacherId: string; teacherName: string } | null;
  logoutTeacher(): Promise<void>;

  createRoom(teacherId: string): Promise<RoomState>;
  getRoom(roomCode: string): Promise<RoomState | null>;

  claimTeam(
    roomCode: string,
    teamId: TeamId,
    sessionSecret: string,
    deviceLabel?: string
  ): Promise<ClaimTeamResult>;

  markTeamReady(
    roomCode: string,
    teamId: TeamId,
    sessionSecret: string,
    ready?: boolean
  ): Promise<{ ok: boolean; room: RoomState | null }>;

  releaseTeam(roomCode: string, teamId: TeamId): Promise<RoomState | null>;

  enterStage(roomCode: string): Promise<RoomState | null>;
  startCountdown(roomCode: string): Promise<RoomState | null>;
  startPlaying(roomCode: string): Promise<RoomState | null>;
  pauseRoom(roomCode: string): Promise<RoomState | null>;
  resumeRoom(roomCode: string): Promise<RoomState | null>;
  resetRound(
    roomCode: string,
    startImmediately?: boolean,
    resetTeamClaims?: boolean
  ): Promise<RoomState | null>;
  endRoom(roomCode: string): Promise<RoomState | null>;
  setRoomOptions(roomCode: string, options: Partial<RoomOptions>): Promise<RoomState | null>;
  sendTeacherHeartbeat(roomCode: string): Promise<RoomState | null>;

  harvestApple(input: {
    roomCode: string;
    requestId: string;
    roundId: string;
    teamId: TeamId;
    sessionSecret: string;
    appleId: string;
  }): Promise<HarvestAppleResult>;

  subscribeRoom(
    roomCode: string,
    onRoomUpdate: RoomStateListener,
    onConnectionChange?: ConnectionStateListener
  ): () => void;
}
