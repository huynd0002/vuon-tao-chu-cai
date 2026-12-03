import { TeamId, TeamState, LetterTarget, MascotId } from '../types/game';

export const TEAM_IDS: TeamId[] = ['team_1', 'team_2', 'team_3'];

export const MAX_SCORE_PER_TEAM = 10;
export const TOTAL_APPLES = 30;
export const TEACHER_HEARTBEAT_TIMEOUT_MS = 12000;
export const COUNTDOWN_DURATION_MS = 3200;

export interface TeamConfig {
  id: TeamId;
  name: string;
  shortName: string;
  mascot: MascotId;
  targetLetter: LetterTarget;
  accentColor: string;
  bgLightClass: string;
  borderClass: string;
  textClass: string;
  badgeBgClass: string;
}

export const TEAM_CONFIGS: Record<TeamId, TeamConfig> = {
  team_1: {
    id: 'team_1',
    name: 'Đội Hoa Sen',
    shortName: 'Hoa Sen',
    mascot: 'lotus',
    targetLetter: 'i',
    accentColor: '#ec4899',
    bgLightClass: 'bg-pink-50',
    borderClass: 'border-pink-400',
    textClass: 'text-pink-800',
    badgeBgClass: 'bg-pink-600',
  },
  team_2: {
    id: 'team_2',
    name: 'Đội Hoa Hồng',
    shortName: 'Hoa Hồng',
    mascot: 'rose',
    targetLetter: 't',
    accentColor: '#dc2626',
    bgLightClass: 'bg-rose-50',
    borderClass: 'border-rose-500',
    textClass: 'text-rose-800',
    badgeBgClass: 'bg-rose-600',
  },
  team_3: {
    id: 'team_3',
    name: 'Đội Hoa Cúc',
    shortName: 'Hoa Cúc',
    mascot: 'daisy',
    targetLetter: 'c',
    accentColor: '#d97706',
    bgLightClass: 'bg-amber-50',
    borderClass: 'border-amber-400',
    textClass: 'text-amber-900',
    badgeBgClass: 'bg-amber-500',
  },
};

/**
 * 10 vị trí treo táo trải rộng rời rạc trên toàn bộ tán cây lớn (theo % chiều rộng và % chiều cao của vùng tán lá).
 * Khoảng cách giữa mọi quả >= 24% theo cả phương ngang và dọc để 10 quả nằm thoáng đãng, không bao giờ che khuất nhau.
 */
export interface TreeSlotCoord {
  slotIndex: number;
  xPercent: number;
  yPercent: number;
}

export const TREE_APPLE_SLOTS: TreeSlotCoord[] = [
  // Tầng đỉnh tán lá (2 quả cách xa nhau)
  { slotIndex: 0, xPercent: 31, yPercent: 11 },
  { slotIndex: 1, xPercent: 69, yPercent: 11 },
  // Tầng trên-giữa (3 quả trải rộng từ mép trái qua phải)
  { slotIndex: 2, xPercent: 13, yPercent: 34 },
  { slotIndex: 3, xPercent: 50, yPercent: 31 },
  { slotIndex: 4, xPercent: 87, yPercent: 34 },
  // Tầng dưới-giữa (3 quả lệch so le với tầng trên)
  { slotIndex: 5, xPercent: 21, yPercent: 61 },
  { slotIndex: 6, xPercent: 50, yPercent: 58 },
  { slotIndex: 7, xPercent: 79, yPercent: 61 },
  // Tầng đáy tán lá (2 quả hai bên sườn tán)
  { slotIndex: 8, xPercent: 33, yPercent: 86 },
  { slotIndex: 9, xPercent: 67, yPercent: 86 },
];

export function createInitialTeams(): Record<TeamId, TeamState> {
  const result = {} as Record<TeamId, TeamState>;
  for (const id of TEAM_IDS) {
    const cfg = TEAM_CONFIGS[id];
    result[id] = {
      ...cfg,
      claimedBySessionHash: null,
      deviceLabel: null,
      connected: false,
      ready: false,
      score: 0,
      completed: false,
      completedAt: null,
      completedRank: null,
      lastActiveAt: null,
    };
  }
  return result;
}
