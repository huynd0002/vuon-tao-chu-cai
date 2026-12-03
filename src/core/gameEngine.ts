import {
  AppleItem,
  ClaimTeamInput,
  ClaimTeamResult,
  HarvestAppleInput,
  HarvestAppleResult,
  HarvestEvent,
  LetterTarget,
  RoomOptions,
  RoomState,
  TeamId,
  TreeIndex,
} from '../types/game';
import {
  COUNTDOWN_DURATION_MS,
  createInitialTeams,
  MAX_SCORE_PER_TEAM,
  TEACHER_HEARTBEAT_TIMEOUT_MS,
  TEAM_CONFIGS,
  TEAM_IDS,
} from './constants';

/**
 * Chuẩn hóa chữ cái về đúng bộ chữ duy nhất hiện tại: 'i' | 't' | 'c'.
 * Tự động chuyển mọi dữ liệu cũ (như 'I', 'T', 'L' hoặc chữ hoa) về 'i', 't', 'c' để không bao giờ xảy ra lỗi kéo đúng mà báo sai!
 */
export function normalizeLetterTarget(raw: string | undefined | null): LetterTarget {
  const clean = String(raw || '')
    .trim()
    .toLowerCase();
  if (clean === 'i') return 'i';
  if (clean === 't') return 't';
  if (clean === 'c' || clean === 'l') return 'c';
  return 'i';
}

/**
 * Tự động nâng cấp / làm sạch RoomState cũ từ bộ nhớ hoặc localStorage sang chuẩn chữ i, t, c.
 */
export function sanitizeRoomStateLetters(room: RoomState): RoomState {
  let changed = false;

  const nextTeams = { ...room.teams };
  for (const id of TEAM_IDS) {
    const cfg = TEAM_CONFIGS[id];
    const current = nextTeams[id];
    if (
      current &&
      (current.targetLetter !== cfg.targetLetter ||
        current.name !== cfg.name ||
        current.shortName !== cfg.shortName ||
        current.mascot !== cfg.mascot ||
        current.bgLightClass !== cfg.bgLightClass ||
        current.borderClass !== cfg.borderClass ||
        current.textClass !== cfg.textClass ||
        current.badgeBgClass !== cfg.badgeBgClass)
    ) {
      nextTeams[id] = {
        ...current,
        name: cfg.name,
        shortName: cfg.shortName,
        mascot: cfg.mascot,
        targetLetter: cfg.targetLetter,
        accentColor: cfg.accentColor,
        bgLightClass: cfg.bgLightClass,
        borderClass: cfg.borderClass,
        textClass: cfg.textClass,
        badgeBgClass: cfg.badgeBgClass,
      };
      changed = true;
    }
  }

  const nextApples = room.apples.map((apple) => {
    const norm = normalizeLetterTarget(apple.letter);
    if (norm !== apple.letter) {
      changed = true;
      return { ...apple, letter: norm };
    }
    return apple;
  });

  if (!changed) return room;
  return {
    ...room,
    teams: nextTeams,
    apples: nextApples,
  };
}

/**
 * Băm nhẹ chuỗi sessionSecret để không lưu trực tiếp secret thô trong state công khai gửi cho mọi client.
 */
export function hashSessionSecret(secret: string): string {
  const trimmed = secret.trim();
  let h1 = 0xdeadbeef ^ trimmed.length;
  let h2 = 0x41c6ce57 ^ trimmed.length;
  for (let i = 0, ch; i < trimmed.length; i++) {
    ch = trimmed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'sh_' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function generateRoundId(now = Date.now()): string {
  const rand = Math.random().toString(36).substring(2, 8);
  return `round_${now}_${rand}`;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Sinh 30 quả táo (10 quả i, 10 quả t, 10 quả c) chia vào 3 cây (mỗi cây 10 quả ở slot 0..9).
 * Đảm bảo mỗi cây đều có trộn lẫn cả 3 chữ i, t, c (mỗi cây có ít nhất 3 quả mỗi loại, cộng 1 quả dư chia đều).
 */
export function generateMixedOrchardApples(): AppleItem[] {
  const distributions: LetterTarget[][] = shuffleArray([
    ['i', 'i', 'i', 'i', 't', 't', 't', 'c', 'c', 'c'],
    ['i', 'i', 'i', 't', 't', 't', 't', 'c', 'c', 'c'],
    ['i', 'i', 'i', 't', 't', 't', 'c', 'c', 'c', 'c'],
  ]);

  const apples: AppleItem[] = [];
  let globalIndex = 1;

  for (let t = 0; t < 3; t++) {
    const treeIndex = t as TreeIndex;
    const lettersForTree = shuffleArray(distributions[t]);
    for (let slotIndex = 0; slotIndex < 10; slotIndex++) {
      apples.push({
        id: `apple_${globalIndex++}`,
        letter: lettersForTree[slotIndex],
        treeIndex,
        slotIndex,
        harvestedBy: null,
        harvestedAt: null,
        harvestSequence: null,
      });
    }
  }

  return apples;
}

export function createRoomState(
  roomCode: string,
  teacherOwnerId = 'teacher_default',
  now = Date.now()
): RoomState {
  return {
    roomCode: roomCode.trim().toUpperCase(),
    teacherOwnerId,
    status: 'waiting',
    roundId: generateRoundId(now),
    countdownEndsAt: null,
    teacherLastSeenAt: now,
    createdAt: now,
    updatedAt: now,
    teams: createInitialTeams(),
    apples: generateMixedOrchardApples(),
    recentEvents: [],
    lastEventSequence: 0,
    processedRequests: {},
    options: {
      hintEnabled: true,
      letterStyle: 'serif-i',
      reduceMotion: false,
    },
  };
}

/**
 * Quy tắc 1 & 6: Giữ chỗ đội nguyên tử.
 */
export function claimTeam(rawRoom: RoomState, input: ClaimTeamInput): ClaimTeamResult {
  const room = sanitizeRoomStateLetters(rawRoom);
  const now = input.now ?? Date.now();
  const team = room.teams[input.teamId];
  if (!team) {
    return {
      ok: false,
      errorCode: 'INVALID_TEAM',
      message: 'Đội không hợp lệ.',
      room,
    };
  }

  const callerHash = hashSessionSecret(input.sessionSecret);

  if (team.claimedBySessionHash && team.claimedBySessionHash !== callerHash) {
    return {
      ok: false,
      errorCode: 'TEAM_ALREADY_CLAIMED',
      message: `${team.name} đã có máy khác chọn. Bé hãy chọn đội còn trống nhé!`,
      room,
    };
  }

  const isRestored = team.claimedBySessionHash === callerHash;
  const nextTeams = { ...room.teams };

  // Chỉ giải phóng đội cũ của CHÍNH phiên này nếu đội cũ đó CHƯA bấm "Sẵn sàng" (ready === false)
  // Đội nào đã được chọn và bấm Sẵn sàng thì được giữ khóa cố định, không bao giờ tự biến mất!
  if (!isRestored && room.status === 'waiting') {
    for (const id of TEAM_IDS) {
      if (
        id !== input.teamId &&
        nextTeams[id].claimedBySessionHash === callerHash &&
        !nextTeams[id].ready
      ) {
        nextTeams[id] = {
          ...nextTeams[id],
          claimedBySessionHash: null,
          deviceLabel: null,
          connected: false,
          ready: false,
          lastActiveAt: null,
        };
      }
    }
  }

  nextTeams[input.teamId] = {
    ...team,
    claimedBySessionHash: callerHash,
    deviceLabel: input.deviceLabel ?? team.deviceLabel ?? `iPad ${team.shortName}`,
    connected: true,
    lastActiveAt: now,
  };

  return {
    ok: true,
    restored: isRestored,
    room: {
      ...room,
      updatedAt: now,
      teams: nextTeams,
    },
  };
}

export function markTeamReady(
  rawRoom: RoomState,
  teamId: TeamId,
  sessionSecret: string,
  ready = true,
  now = Date.now()
): { ok: boolean; room: RoomState } {
  const room = sanitizeRoomStateLetters(rawRoom);
  const team = room.teams[teamId];
  if (!team) return { ok: false, room };
  const callerHash = hashSessionSecret(sessionSecret);
  if (team.claimedBySessionHash !== callerHash) {
    return { ok: false, room };
  }

  return {
    ok: true,
    room: {
      ...room,
      updatedAt: now,
      teams: {
        ...room.teams,
        [teamId]: {
          ...team,
          ready,
          connected: true,
          lastActiveAt: now,
        },
      },
    },
  };
}

export function releaseTeam(rawRoom: RoomState, teamId: TeamId, now = Date.now()): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  const team = room.teams[teamId];
  if (!team) return room;

  return {
    ...room,
    updatedAt: now,
    teams: {
      ...room.teams,
      [teamId]: {
        ...team,
        claimedBySessionHash: null,
        deviceLabel: null,
        connected: false,
        ready: false,
        lastActiveAt: now,
      },
    },
  };
}

export function enterStage(rawRoom: RoomState, now = Date.now()): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  return {
    ...room,
    status: 'staging',
    countdownEndsAt: null,
    teacherLastSeenAt: now,
    updatedAt: now,
  };
}

export function startCountdown(
  rawRoom: RoomState,
  durationMs = COUNTDOWN_DURATION_MS,
  now = Date.now()
): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  return {
    ...room,
    status: 'countdown',
    countdownEndsAt: now + durationMs,
    teacherLastSeenAt: now,
    updatedAt: now,
  };
}

export function startPlaying(rawRoom: RoomState, now = Date.now()): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  return {
    ...room,
    status: 'playing',
    countdownEndsAt: null,
    teacherLastSeenAt: now,
    updatedAt: now,
  };
}

export function pauseRoom(rawRoom: RoomState, now = Date.now()): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  if (room.status !== 'playing' && room.status !== 'countdown') {
    return room;
  }
  return {
    ...room,
    status: 'paused',
    countdownEndsAt: null,
    teacherLastSeenAt: now,
    updatedAt: now,
  };
}

export function resumeRoom(rawRoom: RoomState, now = Date.now()): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  if (room.status !== 'paused' && room.status !== 'paused_by_disconnect') {
    return room;
  }
  return {
    ...room,
    status: 'playing',
    teacherLastSeenAt: now,
    updatedAt: now,
  };
}

export function endRoom(rawRoom: RoomState, now = Date.now()): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  return {
    ...room,
    status: 'finished',
    countdownEndsAt: null,
    teacherLastSeenAt: now,
    updatedAt: now,
  };
}

/**
 * Quy tắc 3 & Yêu cầu 4: Reset / Chơi lại từ máy của cô:
 * - Tạo roundId mới, sinh lại 30 quả táo mới (10 i, 10 t, 10 c), đặt điểm 3 đội về 0/10.
 * - Nếu resetTeamClaims = true: Reset cả phần chọn đội (xóa claimedBySessionHash, ready, connected) để các bé chọn lại đội từ đầu!
 */
export function resetRound(
  rawRoom: RoomState,
  startImmediately = false,
  now = Date.now(),
  resetTeamClaims = false
): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  const nextTeams = { ...room.teams };
  for (const id of TEAM_IDS) {
    nextTeams[id] = {
      ...nextTeams[id],
      targetLetter: TEAM_CONFIGS[id].targetLetter,
      score: 0,
      completed: false,
      completedAt: null,
      completedRank: null,
      ...(resetTeamClaims
        ? {
            claimedBySessionHash: null,
            deviceLabel: null,
            connected: false,
            ready: false,
          }
        : {}),
    };
  }

  return {
    ...room,
    status: resetTeamClaims ? 'waiting' : startImmediately ? 'playing' : 'staging',
    roundId: generateRoundId(now),
    countdownEndsAt: null,
    teacherLastSeenAt: now,
    updatedAt: now,
    teams: nextTeams,
    apples: generateMixedOrchardApples(),
    recentEvents: [],
    lastEventSequence: 0,
    processedRequests: {},
  };
}

export function setRoomOptions(
  rawRoom: RoomState,
  partialOptions: Partial<RoomOptions>,
  now = Date.now()
): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  return {
    ...room,
    updatedAt: now,
    options: {
      ...room.options,
      ...partialOptions,
    },
  };
}

export function recordTeacherHeartbeat(rawRoom: RoomState, now = Date.now()): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  return {
    ...room,
    teacherLastSeenAt: now,
  };
}

export function checkTeacherHeartbeatTimeout(
  rawRoom: RoomState,
  now = Date.now(),
  timeoutMs = TEACHER_HEARTBEAT_TIMEOUT_MS
): RoomState {
  const room = sanitizeRoomStateLetters(rawRoom);
  if (room.status === 'playing' && now - room.teacherLastSeenAt > timeoutMs) {
    return {
      ...room,
      status: 'paused_by_disconnect',
      updatedAt: now,
    };
  }
  return room;
}

/**
 * Quy tắc 2, 3, 4, 7, 9: Xử lý thu hoạch quả táo nguyên tử tại máy chủ.
 * So sánh chữ cái đã chuẩn hóa (i, t, c) để không bao giờ bị báo sai do khác biệt chữ hoa/thường hay dữ liệu cũ.
 */
export function harvestApple(rawRoom: RoomState, input: HarvestAppleInput): HarvestAppleResult {
  const room = sanitizeRoomStateLetters(rawRoom);
  const now = input.now ?? Date.now();

  // 1. Kiểm tra Idempotency theo requestId (Quy tắc 2)
  const existingRecord = room.processedRequests[input.requestId];
  if (existingRecord) {
    return {
      ok: existingRecord.ok,
      idempotentReplay: true,
      errorCode: existingRecord.errorCode,
      event: existingRecord.event,
      room,
    };
  }

  // 2. Kiểm tra roundId (Quy tắc 3: Không nhận lệnh từ lượt cũ)
  if (input.roundId !== room.roundId) {
    return {
      ok: false,
      errorCode: 'STALE_ROUND',
      message: 'Lượt chơi đã thay đổi.',
      room,
    };
  }

  // 3. Kiểm tra trạng thái phòng đang mở (Quy tắc 4: Tạm dừng thực sự)
  if (room.status !== 'playing') {
    return {
      ok: false,
      errorCode: 'ROOM_NOT_PLAYING',
      message: 'Trò chơi đang tạm dừng hoặc chưa bắt đầu.',
      room,
    };
  }

  // 4. Kiểm tra đội và phiên điều khiển (Quy tắc 7)
  const team = room.teams[input.teamId];
  const callerHash = hashSessionSecret(input.sessionSecret);
  if (!team || !team.claimedBySessionHash || team.claimedBySessionHash !== callerHash) {
    return {
      ok: false,
      errorCode: 'SESSION_MISMATCH',
      message: 'Thiết bị không còn giữ quyền điều khiển đội này.',
      room,
    };
  }

  // 5. Kiểm tra đội đã đủ 10/10 chưa
  if (team.completed || team.score >= MAX_SCORE_PER_TEAM) {
    return {
      ok: false,
      errorCode: 'TEAM_COMPLETED',
      message: 'Đội của bé đã thu hoạch đủ 10/10 quả táo rồi!',
      room,
    };
  }

  // 6. Tìm quả táo
  const appleIndex = room.apples.findIndex((a) => a.id === input.appleId);
  if (appleIndex === -1) {
    return {
      ok: false,
      errorCode: 'APPLE_NOT_FOUND',
      message: 'Không tìm thấy quả táo này.',
      room,
    };
  }

  const apple = room.apples[appleIndex];

  // 7. Quả táo đã được thu hoạch trước đó?
  if (apple.harvestedBy !== null) {
    return {
      ok: false,
      errorCode: 'APPLE_ALREADY_HARVESTED',
      message: 'Quả táo này đã được hái rồi.',
      room,
    };
  }

  // 8. Kiểm tra chữ trên quả táo (đã chuẩn hóa về bộ chữ i, t, c) có khớp với chữ mục tiêu của đội không
  const normalizedAppleLetter = normalizeLetterTarget(apple.letter);
  const normalizedTeamTarget = normalizeLetterTarget(team.targetLetter);

  if (normalizedAppleLetter !== normalizedTeamTarget) {
    return {
      ok: false,
      errorCode: 'WRONG_LETTER',
      message: `Quả này mang chữ "${normalizedAppleLetter}". ${team.name} hãy tìm chữ "${normalizedTeamTarget}" nhé!`,
      room,
    };
  }

  // 9. Hợp lệ -> Cập nhật quả táo, cộng điểm đội, sinh HarvestEvent
  const nextSequence = room.lastEventSequence + 1;
  const updatedApple: AppleItem = {
    ...apple,
    letter: normalizedAppleLetter,
    harvestedBy: team.id,
    harvestedAt: now,
    harvestSequence: nextSequence,
  };

  const nextApples = [...room.apples];
  nextApples[appleIndex] = updatedApple;

  const nextScore = Math.min(MAX_SCORE_PER_TEAM, team.score + 1);
  const nextCompleted = nextScore >= MAX_SCORE_PER_TEAM;

  // Tính thứ hạng hoàn thành (1, 2, 3) nếu đội vừa chạm mốc 10/10
  let completedRank = team.completedRank ?? null;
  let completedAt = team.completedAt ?? null;
  if (nextCompleted && !team.completed) {
    const alreadyCompletedCount = TEAM_IDS.filter(
      (id) => id !== team.id && room.teams[id].completed
    ).length;
    completedRank = alreadyCompletedCount + 1;
    completedAt = now;
  }

  const updatedTeam = {
    ...team,
    targetLetter: normalizedTeamTarget,
    score: nextScore,
    completed: nextCompleted,
    completedAt,
    completedRank,
    connected: true,
    lastActiveAt: now,
  };

  const nextTeams = {
    ...room.teams,
    [team.id]: updatedTeam,
  };

  const allCompleted = TEAM_IDS.every((id) => nextTeams[id].completed);

  const event: HarvestEvent = {
    sequence: nextSequence,
    requestId: input.requestId,
    roundId: room.roundId,
    appleId: apple.id,
    teamId: team.id,
    letter: normalizedAppleLetter,
    treeIndex: apple.treeIndex,
    slotIndex: apple.slotIndex,
    timestamp: now,
  };

  const nextRecentEvents = [...room.recentEvents.slice(-29), event];

  const nextProcessedRequests = {
    ...room.processedRequests,
    [input.requestId]: {
      ok: true,
      event,
      timestamp: now,
    },
  };

  const nextRoom: RoomState = {
    ...room,
    status: allCompleted ? 'finished' : room.status,
    updatedAt: now,
    teams: nextTeams,
    apples: nextApples,
    recentEvents: nextRecentEvents,
    lastEventSequence: nextSequence,
    processedRequests: nextProcessedRequests,
  };

  return {
    ok: true,
    event,
    room: nextRoom,
  };
}
