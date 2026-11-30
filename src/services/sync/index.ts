import { TeamId } from '../../types/game';
import { LocalServerAdapter } from './localAdapter';
import { SupabaseAdapter } from './supabaseAdapter';
import { GameSyncAdapter } from './types';

const STUDENT_SESSION_SECRET_KEY = 'vuon_tao_student_secret_v2';
const STUDENT_ACTIVE_CLAIM_KEY = 'vuon_tao_student_claim_v2';

let adapterInstance: GameSyncAdapter | null = null;

export function getSyncAdapter(): GameSyncAdapter {
  if (adapterInstance) return adapterInstance;

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseAnonKey) {
    adapterInstance = new SupabaseAdapter(supabaseUrl, supabaseAnonKey);
  } else {
    adapterInstance = new LocalServerAdapter();
  }
  return adapterInstance;
}

/**
 * Lấy storage riêng biệt cho từng Tab/Thiết bị:
 * Dùng `sessionStorage` làm mặc định để mỗi tab trình duyệt (khi mở nhiều tab trên cùng 1 máy hoặc 3 iPad khác nhau)
 * có một mã phiên (sessionSecret) hoàn toàn ĐỘC LẬP, không bao giờ xảy ra hiện tượng Tab 2 chọn Đội 2 làm Tab 1 bị mất Đội 1!
 * Vẫn giữ nguyên phiên khi F5 tải lại trang trong cùng tab/iPad đó.
 */
function getTabScopedStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return window.localStorage;
  }
}

export function getOrCreateStudentSessionSecret(simTeamKey?: string): string {
  const store = getTabScopedStorage();
  if (!store) return 'server_test_secret';

  const storageKey = simTeamKey
    ? `${STUDENT_SESSION_SECRET_KEY}_${simTeamKey}`
    : STUDENT_SESSION_SECRET_KEY;

  let secret = store.getItem(storageKey);
  if (!secret) {
    const randomPart =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random()
            .toString(36)
            .slice(2)}`;
    secret = `stu_sec_${randomPart}`;
    store.setItem(storageKey, secret);
  }
  return secret;
}

export interface SavedStudentClaim {
  roomCode: string;
  teamId: TeamId;
}

export function saveStudentClaim(claim: SavedStudentClaim, simTeamKey?: string): void {
  const store = getTabScopedStorage();
  if (!store) return;
  const key = simTeamKey ? `${STUDENT_ACTIVE_CLAIM_KEY}_${simTeamKey}` : STUDENT_ACTIVE_CLAIM_KEY;
  store.setItem(key, JSON.stringify(claim));
}

export function loadSavedStudentClaim(simTeamKey?: string): SavedStudentClaim | null {
  const store = getTabScopedStorage();
  if (!store) return null;
  const key = simTeamKey ? `${STUDENT_ACTIVE_CLAIM_KEY}_${simTeamKey}` : STUDENT_ACTIVE_CLAIM_KEY;
  try {
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as SavedStudentClaim) : null;
  } catch {
    return null;
  }
}

export function clearSavedStudentClaim(simTeamKey?: string): void {
  const store = getTabScopedStorage();
  if (!store) return;
  const key = simTeamKey ? `${STUDENT_ACTIVE_CLAIM_KEY}_${simTeamKey}` : STUDENT_ACTIVE_CLAIM_KEY;
  store.removeItem(key);
}
