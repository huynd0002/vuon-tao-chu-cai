import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryRoomStore } from '../../server/localRoomServer';
import {
  getOrCreateStudentSessionSecret,
  saveStudentClaim,
  loadSavedStudentClaim,
  clearSavedStudentClaim,
} from '../services/sync';

describe('InMemoryRoomStore & Student Session Recovery', () => {
  let store: InMemoryRoomStore;

  beforeEach(() => {
    store = new InMemoryRoomStore();
    localStorage.clear();
  });

  it('Tạo phòng với mã 4 chữ số, thông báo qua subscriber và tự chuyển countdown -> playing khi hết giờ', () => {
    const room = store.createRoom('teacher-1', '2468');
    expect(room.roomCode).toBe('2468');

    const updates: string[] = [];
    const unsub = store.subscribe('2468', (r) => {
      updates.push(r.status);
    });

    store.updateRoom('2468', (r) => ({
      ...r,
      status: 'countdown',
      countdownEndsAt: Date.now() - 10,
    }));

    store.tickTimers();
    const afterTick = store.getRoom('2468');
    expect(afterTick?.status).toBe('playing');
    expect(updates).toContain('playing');
    unsub();
  });

  it('Lưu và khôi phục sessionSecret & đội đã chọn của học sinh trên localStorage (hỗ trợ cả simTeam độc lập)', () => {
    const secretMain = getOrCreateStudentSessionSecret();
    const secretMainAgain = getOrCreateStudentSessionSecret();
    expect(secretMain).toBe(secretMainAgain);

    const secretSim1 = getOrCreateStudentSessionSecret('team_1');
    const secretSim2 = getOrCreateStudentSessionSecret('team_2');
    expect(secretSim1).not.toBe(secretSim2);
    expect(secretSim1).not.toBe(secretMain);

    saveStudentClaim({ roomCode: '2468', teamId: 'team_1' });
    expect(loadSavedStudentClaim()).toEqual({ roomCode: '2468', teamId: 'team_1' });

    clearSavedStudentClaim();
    expect(loadSavedStudentClaim()).toBeNull();
  });
});
