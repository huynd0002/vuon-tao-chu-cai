export type LetterTarget = 'i' | 't' | 'c';

export type TeamId = 'team_1' | 'team_2' | 'team_3';

export type MascotId = 'rabbit' | 'bear' | 'cat';

export type RoomStatus =
  | 'waiting'
  | 'staging'
  | 'countdown'
  | 'playing'
  | 'paused'
  | 'paused_by_disconnect'
  | 'finished';

export type LetterStyle = 'serif-i' | 'sans-i';

export type TreeIndex = 0 | 1 | 2;

export interface AppleItem {
  id: string;
  letter: LetterTarget;
  treeIndex: TreeIndex;
  slotIndex: number; // 0..9
  harvestedBy: TeamId | null;
  harvestedAt: number | null;
  harvestSequence: number | null;
}

export interface TeamState {
  id: TeamId;
  name: string;
  shortName: string;
  mascot: 'rabbit' | 'bear' | 'cat';
  targetLetter: LetterTarget;
  accentColor: string;
  bgLightClass: string;
  borderClass: string;
  textClass: string;
  badgeBgClass: string;
  claimedBySessionHash: string | null;
  deviceLabel: string | null;
  connected: boolean;
  ready: boolean;
  score: number;
  completed: boolean;
  completedAt: number | null;
  completedRank: number | null;
  lastActiveAt: number | null;
}

export interface HarvestEvent {
  sequence: number;
  requestId: string;
  roundId: string;
  appleId: string;
  teamId: TeamId;
  letter: LetterTarget;
  treeIndex: TreeIndex;
  slotIndex: number;
  timestamp: number;
}

export interface RoomOptions {
  hintEnabled: boolean;
  letterStyle: LetterStyle;
  reduceMotion: boolean;
}

export interface ProcessedRequestRecord {
  ok: boolean;
  errorCode?: HarvestErrorCode;
  event?: HarvestEvent;
  timestamp: number;
}

export interface RoomState {
  roomCode: string;
  teacherOwnerId: string;
  status: RoomStatus;
  roundId: string;
  countdownEndsAt: number | null;
  teacherLastSeenAt: number;
  createdAt: number;
  updatedAt: number;
  teams: Record<TeamId, TeamState>;
  apples: AppleItem[];
  recentEvents: HarvestEvent[];
  lastEventSequence: number;
  processedRequests: Record<string, ProcessedRequestRecord>;
  options: RoomOptions;
}

export type ClaimErrorCode = 'TEAM_ALREADY_CLAIMED' | 'INVALID_TEAM';

export interface ClaimTeamInput {
  teamId: TeamId;
  sessionSecret: string;
  deviceLabel?: string;
  now?: number;
}

export interface ClaimTeamResult {
  ok: boolean;
  restored?: boolean;
  errorCode?: ClaimErrorCode;
  message?: string;
  room: RoomState;
}

export type HarvestErrorCode =
  | 'ROOM_NOT_PLAYING'
  | 'STALE_ROUND'
  | 'SESSION_MISMATCH'
  | 'TEAM_COMPLETED'
  | 'APPLE_NOT_FOUND'
  | 'APPLE_ALREADY_HARVESTED'
  | 'WRONG_LETTER';

export interface HarvestAppleInput {
  requestId: string;
  roundId: string;
  teamId: TeamId;
  sessionSecret: string;
  appleId: string;
  now?: number;
}

export interface HarvestAppleResult {
  ok: boolean;
  idempotentReplay?: boolean;
  errorCode?: HarvestErrorCode;
  message?: string;
  event?: HarvestEvent;
  room: RoomState;
}
