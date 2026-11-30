import { TeamId } from '../../types/game';
import { LocalServerAdapter } from './localAdapter';
import { SupabaseAdapter } from './supabaseAdapter';
import { GameSyncAdapter } from './types';

const STUDENT_SESSION_SECRET_KEY = 'vuon_tao_student_secret_v1';
const STUDENT_ACTIVE_CLAIM_KEY = 'vuon_tao_student_claim_v1';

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
 * Quy tắc 6: Lấy hoặc tạo mã khôi phục phiên bí mật của thiết bị học sinh.
 * Nếu trên URL có ?simTeam=team_X (chế độ mở tab mô phỏng nhanh cho cô giáo test 3 đội trên cùng trình duyệt),
 * sinh secret riêng theo tab simTeam để 3 tab trên cùng máy đóng vai 3 iPad độc lập.
 */
export function getOrCreateStudentSessionSecret(simTeamKey?: string): string {
  if (typeof window === 'undefined') return 'server_test_secret';

  const storageKey = simTeamKey
    ? `${STUDENT_SESSION_SECRET_KEY}_${simTeamKey}`
    : STUDENT_SESSION_SECRET_KEY;

  let secret = localStorage.getItem(storageKey);
  if (!secret) {
    const randomPart =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    secret = `stu_sec_${randomPart}`;
    localStorage.setItem(storageKey, secret);
  }
  return secret;
}

export interface SavedStudentClaim {
  roomCode: string;
  teamId: TeamId;
}

export function saveStudentClaim(claim: SavedStudentClaim, simTeamKey?: string): void {
  if (typeof window === 'undefined') return;
  const key = simTeamKey ? `${STUDENT_ACTIVE_CLAIM_KEY}_${simTeamKey}` : STUDENT_ACTIVE_CLAIM_KEY;
  localStorage.setItem(key, JSON.stringify(claim));
}

export function loadSavedStudentClaim(simTeamKey?: string): SavedStudentClaim | null {
  if (typeof window === 'undefined') return null;
  const key = simTeamKey ? `${STUDENT_ACTIVE_CLAIM_KEY}_${simTeamKey}` : STUDENT_ACTIVE_CLAIM_KEY;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as SavedStudentClaim) : null;
  } catch {
    return null;
  }
}

export function clearSavedStudentClaim(simTeamKey?: string): void {
  if (typeof window === 'undefined') return;
  const key = simTeamKey ? `${STUDENT_ACTIVE_CLAIM_KEY}_${simTeamKey}` : STUDENT_ACTIVE_CLAIM_KEY;
  localStorage.removeItem(key);
}
