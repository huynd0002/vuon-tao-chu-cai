import { describe, it, expect } from 'vitest';
import {
  createRoomState,
  claimTeam,
  markTeamReady,
  startCountdown,
  startPlaying,
  pauseRoom,
  resumeRoom,
  resetRound,
  endRoom,
  releaseTeam,
  harvestApple,
  recordTeacherHeartbeat,
  checkTeacherHeartbeatTimeout,
  setRoomOptions,
} from '../core/gameEngine';

describe('Vườn táo chữ cái (i, t, c) — Core Game Engine (9 Quy tắc bắt buộc)', () => {
  it('1. Khởi tạo phòng với 3 đội cố định (i, t, c) và đúng 30 quả táo trộn trên 3 cây', () => {
    const room = createRoomState('2468', 'teacher-1');

    expect(room.roomCode).toBe('2468');
    expect(room.status).toBe('waiting');
    expect(room.apples).toHaveLength(30);

    // Đúng 3 đội cố định: Đội Hoa Sen = i, Đội Hoa Hồng = t, Đội Hoa Cúc = c
    expect(room.teams.team_1.name).toBe('Đội Hoa Sen');
    expect(room.teams.team_1.mascot).toBe('lotus');
    expect(room.teams.team_1.targetLetter).toBe('i');
    expect(room.teams.team_2.name).toBe('Đội Hoa Hồng');
    expect(room.teams.team_2.mascot).toBe('rose');
    expect(room.teams.team_2.targetLetter).toBe('t');
    expect(room.teams.team_3.name).toBe('Đội Hoa Cúc');
    expect(room.teams.team_3.mascot).toBe('daisy');
    expect(room.teams.team_3.targetLetter).toBe('c');

    // Tổng 10 quả mỗi chữ
    const countI = room.apples.filter((a) => a.letter === 'i').length;
    const countT = room.apples.filter((a) => a.letter === 't').length;
    const countC = room.apples.filter((a) => a.letter === 'c').length;
    expect(countI).toBe(10);
    expect(countT).toBe(10);
    expect(countC).toBe(10);

    // Mỗi cây có đúng 10 quả ở các slot 0..9 không trùng lặp và đều có trộn lẫn cả i, t, c
    for (const treeIdx of [0, 1, 2] as const) {
      const treeApples = room.apples.filter((a) => a.treeIndex === treeIdx);
      expect(treeApples).toHaveLength(10);

      const slots = new Set(treeApples.map((a) => a.slotIndex));
      expect(slots.size).toBe(10);

      const lettersOnTree = new Set(treeApples.map((a) => a.letter));
      expect(lettersOnTree.has('i')).toBe(true);
      expect(lettersOnTree.has('t')).toBe(true);
      expect(lettersOnTree.has('c')).toBe(true);
    }
  });

  it('2. Quy tắc 1 & 6: Không chọn trùng đội giữa 2 iPad khác nhau; cho phép khôi phục phiên với cùng sessionSecret', () => {
    let room = createRoomState('1357', 'teacher-1');

    // iPad A chọn Đội 1 (Đội Thỏ)
    const claimA = claimTeam(room, {
      teamId: 'team_1',
      sessionSecret: 'secret-ipad-A',
      deviceLabel: 'iPad Đội Thỏ',
    });
    expect(claimA.ok).toBe(true);
    room = claimA.room;
    expect(room.teams.team_1.connected).toBe(true);

    // iPad B cố chọn Đội 1 cùng lúc -> bị từ chối
    const claimB = claimTeam(room, {
      teamId: 'team_1',
      sessionSecret: 'secret-ipad-B',
      deviceLabel: 'iPad Khác',
    });
    expect(claimB.ok).toBe(false);
    expect(claimB.errorCode).toBe('TEAM_ALREADY_CLAIMED');

    // iPad A tải lại trang (F5) gửi lại đúng secret-ipad-A -> khôi phục đội thành công
    const reclaimA = claimTeam(room, {
      teamId: 'team_1',
      sessionSecret: 'secret-ipad-A',
      deviceLabel: 'iPad Đội Thỏ',
    });
    expect(reclaimA.ok).toBe(true);
    expect(reclaimA.restored).toBe(true);

    // Khi Đội 1 đã bấm Sẵn sàng, kể cả nếu cùng secret hoặc máy khác chọn Đội 2 và Đội 3 thì Đội 1 vẫn giữ nguyên trạng thái Đã chọn & Sẵn sàng
    room = markTeamReady(room, 'team_1', 'secret-ipad-A', true).room;
    expect(room.teams.team_1.ready).toBe(true);

    room = claimTeam(room, {
      teamId: 'team_2',
      sessionSecret: 'secret-ipad-2',
    }).room;
    room = markTeamReady(room, 'team_2', 'secret-ipad-2', true).room;

    room = claimTeam(room, {
      teamId: 'team_3',
      sessionSecret: 'secret-ipad-3',
    }).room;
    room = markTeamReady(room, 'team_3', 'secret-ipad-3', true).room;

    expect(room.teams.team_1.ready).toBe(true);
    expect(room.teams.team_2.ready).toBe(true);
    expect(room.teams.team_3.ready).toBe(true);
  });

  it('3. Quy tắc 2: Thu hoạch đúng chữ cộng 1 điểm, quả lưu vào rổ đội đó; gửi lặp cùng requestId hoặc thu hoạch lại cùng quả không cộng điểm 2 lần', () => {
    let room = createRoomState('2468', 'teacher-1');
    room = claimTeam(room, { teamId: 'team_1', sessionSecret: 'sec-1' }).room;
    room = markTeamReady(room, 'team_1', 'sec-1').room;
    room = startPlaying(room);

    const targetApple = room.apples.find((a) => a.letter === 'i')!;

    // Thu hoạch lần 1
    const res1 = harvestApple(room, {
      requestId: 'req-001',
      roundId: room.roundId,
      teamId: 'team_1',
      sessionSecret: 'sec-1',
      appleId: targetApple.id,
    });
    expect(res1.ok).toBe(true);
    expect(res1.room.teams.team_1.score).toBe(1);
    const updatedApple = res1.room.apples.find((a) => a.id === targetApple.id)!;
    expect(updatedApple.harvestedBy).toBe('team_1');
    expect(updatedApple.letter).toBe('i');
    expect(res1.event).toBeDefined();
    room = res1.room;

    // Gửi lặp cùng requestId -> trả về kết quả idempotent, điểm vẫn là 1
    const resDuplicateReq = harvestApple(room, {
      requestId: 'req-001',
      roundId: room.roundId,
      teamId: 'team_1',
      sessionSecret: 'sec-1',
      appleId: targetApple.id,
    });
    expect(resDuplicateReq.ok).toBe(true);
    expect(resDuplicateReq.idempotentReplay).toBe(true);
    expect(resDuplicateReq.room.teams.team_1.score).toBe(1);

    // Gửi requestId mới nhưng cố thu hoạch lại quả đã hái -> từ chối
    const resAlreadyHarvested = harvestApple(room, {
      requestId: 'req-002',
      roundId: room.roundId,
      teamId: 'team_1',
      sessionSecret: 'sec-1',
      appleId: targetApple.id,
    });
    expect(resAlreadyHarvested.ok).toBe(false);
    expect(resAlreadyHarvested.errorCode).toBe('APPLE_ALREADY_HARVESTED');
    expect(resAlreadyHarvested.room.teams.team_1.score).toBe(1);
  });

  it('4. Kéo nhầm chữ: trả về WRONG_LETTER, không trừ điểm, táo vẫn còn trên cây', () => {
    let room = createRoomState('2468', 'teacher-1');
    room = claimTeam(room, { teamId: 'team_1', sessionSecret: 'sec-1' }).room;
    room = startPlaying(room);

    // Đội 1 tìm i nhưng kéo quả t
    const wrongApple = room.apples.find((a) => a.letter === 't')!;
    const res = harvestApple(room, {
      requestId: 'req-wrong-1',
      roundId: room.roundId,
      teamId: 'team_1',
      sessionSecret: 'sec-1',
      appleId: wrongApple.id,
    });

    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('WRONG_LETTER');
    expect(res.room.teams.team_1.score).toBe(0);
    expect(res.room.apples.find((a) => a.id === wrongApple.id)!.harvestedBy).toBeNull();
  });

  it('5. Quy tắc 3: Chơi lại (resetRound) tạo roundId mới và từ chối mọi lệnh từ roundId cũ', () => {
    let room = createRoomState('2468', 'teacher-1');
    room = claimTeam(room, { teamId: 'team_1', sessionSecret: 'sec-1' }).room;
    room = startPlaying(room);

    const oldRoundId = room.roundId;
    room = resetRound(room, true);
    expect(room.roundId).not.toBe(oldRoundId);
    expect(room.status).toBe('playing');

    const appleI = room.apples.find((a) => a.letter === 'i')!;
    const staleRes = harvestApple(room, {
      requestId: 'req-stale',
      roundId: oldRoundId,
      teamId: 'team_1',
      sessionSecret: 'sec-1',
      appleId: appleI.id,
    });

    expect(staleRes.ok).toBe(false);
    expect(staleRes.errorCode).toBe('STALE_ROUND');
    expect(staleRes.room.teams.team_1.score).toBe(0);
  });

  it('6. Quy tắc 4 & 8: Tạm dừng thực sự và tự động tạm dừng khi cô mất kết nối quá ngưỡng', () => {
    let room = createRoomState('2468', 'teacher-1', 1000);
    room = claimTeam(room, { teamId: 'team_2', sessionSecret: 'sec-2' }).room;
    room = startPlaying(room, 1000);

    // Cô bấm tạm dừng
    room = pauseRoom(room);
    expect(room.status).toBe('paused');

    const appleT = room.apples.find((a) => a.letter === 't')!;
    const pausedHarvest = harvestApple(room, {
      requestId: 'req-paused',
      roundId: room.roundId,
      teamId: 'team_2',
      sessionSecret: 'sec-2',
      appleId: appleT.id,
    });
    expect(pausedHarvest.ok).toBe(false);
    expect(pausedHarvest.errorCode).toBe('ROOM_NOT_PLAYING');

    // Cô bấm tiếp tục
    room = resumeRoom(room, 2000);
    expect(room.status).toBe('playing');

    // Quá 13 giây không có heartbeat của cô (ngưỡng 12000ms)
    room = checkTeacherHeartbeatTimeout(room, 15500, 12000);
    expect(room.status).toBe('paused_by_disconnect');

    const disconnectHarvest = harvestApple(room, {
      requestId: 'req-disc',
      roundId: room.roundId,
      teamId: 'team_2',
      sessionSecret: 'sec-2',
      appleId: appleT.id,
    });
    expect(disconnectHarvest.ok).toBe(false);
    expect(disconnectHarvest.errorCode).toBe('ROOM_NOT_PLAYING');

    // Cô kết nối lại và gửi heartbeat + resume
    room = recordTeacherHeartbeat(room, 16000);
    room = resumeRoom(room, 16000);
    expect(room.status).toBe('playing');
  });

  it('7. Quy tắc 7: Cô giải phóng đội để đổi iPad mới; phiên cũ không được gửi lệnh nữa, điểm đội vẫn giữ nguyên', () => {
    let room = createRoomState('2468', 'teacher-1');
    room = claimTeam(room, { teamId: 'team_3', sessionSecret: 'old-ipad' }).room;
    room = startPlaying(room);

    const firstC = room.apples.find((a) => a.letter === 'c')!;
    room = harvestApple(room, {
      requestId: 'req-c-1',
      roundId: room.roundId,
      teamId: 'team_3',
      sessionSecret: 'old-ipad',
      appleId: firstC.id,
    }).room;
    expect(room.teams.team_3.score).toBe(1);

    // Cô giải phóng Đội 3
    room = releaseTeam(room, 'team_3');
    expect(room.teams.team_3.claimedBySessionHash).toBeNull();
    expect(room.teams.team_3.score).toBe(1);

    // iPad mới nhận Đội 3
    const newClaim = claimTeam(room, { teamId: 'team_3', sessionSecret: 'new-ipad' });
    expect(newClaim.ok).toBe(true);
    room = newClaim.room;

    // iPad cũ cố gửi lệnh -> bị từ chối với SESSION_MISMATCH
    const secondC = room.apples.find((a) => a.letter === 'c' && !a.harvestedBy)!;
    const oldAttempt = harvestApple(room, {
      requestId: 'req-c-old',
      roundId: room.roundId,
      teamId: 'team_3',
      sessionSecret: 'old-ipad',
      appleId: secondC.id,
    });
    expect(oldAttempt.ok).toBe(false);
    expect(oldAttempt.errorCode).toBe('SESSION_MISMATCH');

    // iPad mới thu hoạch thành công -> điểm lên 2
    const newAttempt = harvestApple(room, {
      requestId: 'req-c-new',
      roundId: room.roundId,
      teamId: 'team_3',
      sessionSecret: 'new-ipad',
      appleId: secondC.id,
    });
    expect(newAttempt.ok).toBe(true);
    expect(newAttempt.room.teams.team_3.score).toBe(2);
  });

  it('8. Khi cả 3 đội đạt 10/10 (tổng 30 quả), từng đội đánh dấu completed và phòng tự động chuyển sang finished', () => {
    let room = createRoomState('9999', 'teacher-1');
    room = claimTeam(room, { teamId: 'team_1', sessionSecret: 's1' }).room;
    room = claimTeam(room, { teamId: 'team_2', sessionSecret: 's2' }).room;
    room = claimTeam(room, { teamId: 'team_3', sessionSecret: 's3' }).room;
    room = startPlaying(room);

    const applesI = room.apples.filter((a) => a.letter === 'i');
    const applesT = room.apples.filter((a) => a.letter === 't');
    const applesC = room.apples.filter((a) => a.letter === 'c');

    applesI.forEach((a, idx) => {
      const r = harvestApple(room, {
        requestId: `i-${idx}`,
        roundId: room.roundId,
        teamId: 'team_1',
        sessionSecret: 's1',
        appleId: a.id,
      });
      expect(r.ok).toBe(true);
      room = r.room;
    });
    expect(room.teams.team_1.score).toBe(10);
    expect(room.teams.team_1.completed).toBe(true);
    expect(room.teams.team_1.completedRank).toBe(1);
    expect(room.status).toBe('playing');

    applesT.forEach((a, idx) => {
      room = harvestApple(room, {
        requestId: `t-${idx}`,
        roundId: room.roundId,
        teamId: 'team_2',
        sessionSecret: 's2',
        appleId: a.id,
      }).room;
    });
    expect(room.teams.team_2.completed).toBe(true);
    expect(room.teams.team_2.completedRank).toBe(2);
    expect(room.status).toBe('playing');

    applesC.forEach((a, idx) => {
      room = harvestApple(room, {
        requestId: `c-${idx}`,
        roundId: room.roundId,
        teamId: 'team_3',
        sessionSecret: 's3',
        appleId: a.id,
      }).room;
    });
    expect(room.teams.team_3.completed).toBe(true);
    expect(room.teams.team_3.completedRank).toBe(3);
    expect(room.status).toBe('finished');
    expect(room.apples.every((a) => a.harvestedBy !== null)).toBe(true);
    expect(room.lastEventSequence).toBe(30);

    // Kiểm tra Reset toàn bộ phần chọn đội từ máy của cô (resetTeamClaims = true)
    room = resetRound(room, false, Date.now(), true);
    expect(room.status).toBe('waiting');
    expect(room.teams.team_1.claimedBySessionHash).toBeNull();
    expect(room.teams.team_2.claimedBySessionHash).toBeNull();
    expect(room.teams.team_3.claimedBySessionHash).toBeNull();
    expect(room.teams.team_1.completedRank).toBeNull();
  });

  it('9. Tùy chọn phòng & tự động chuẩn hóa dữ liệu phòng cũ (I, T, L -> i, t, c) để không bao giờ kéo đúng chữ mà báo sai', () => {
    let room = createRoomState('2468', 'teacher-1', 1000);
    room = startCountdown(room, 3000, 1000);
    expect(room.status).toBe('countdown');
    expect(room.countdownEndsAt).toBe(4000);

    room = setRoomOptions(room, { hintEnabled: false, letterStyle: 'sans-i', reduceMotion: true });
    expect(room.options.hintEnabled).toBe(false);
    expect(room.options.letterStyle).toBe('sans-i');
    expect(room.options.reduceMotion).toBe(true);

    // Giả lập phòng cũ có chữ 'L' hoặc 'I' hoa từ phiên trước
    room = claimTeam(room, { teamId: 'team_3', sessionSecret: 'sec-3' }).room;
    room = startPlaying(room);
    const legacyRoom = {
      ...room,
      teams: {
        ...room.teams,
        team_3: { ...room.teams.team_3, targetLetter: 'L' as any },
      },
      apples: room.apples.map((a, idx) =>
        idx === 0 ? { ...a, letter: 'c' as const, harvestedBy: null } : a
      ),
    };

    const res = harvestApple(legacyRoom, {
      requestId: 'req-legacy-fix',
      roundId: legacyRoom.roundId,
      teamId: 'team_3',
      sessionSecret: 'sec-3',
      appleId: legacyRoom.apples[0].id,
    });
    expect(res.ok).toBe(true);
    expect(res.room.teams.team_3.targetLetter).toBe('c');
    expect(res.room.teams.team_3.score).toBe(1);

    room = endRoom(res.room);
    expect(room.status).toBe('finished');
  });
});
