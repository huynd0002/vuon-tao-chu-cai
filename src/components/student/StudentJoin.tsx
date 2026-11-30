import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Delete, Lock, Volume2 } from 'lucide-react';
import { RoomState, TeamId } from '../../types/game';
import { TEAM_IDS } from '../../core/constants';
import { hashSessionSecret } from '../../core/gameEngine';
import { MascotBadge } from '../common/MascotBadge';
import { LetterVectorGlyph } from '../common/AppleSvg';
import { soundService } from '../../services/audio';

interface StudentJoinProps {
  initialRoomCode?: string;
  room: RoomState | null;
  claimedTeamId: TeamId | null;
  sessionSecret: string;
  errorMessage: string | null;
  onSubmitRoomCode: (roomCode: string) => Promise<void>;
  onSelectTeam: (teamId: TeamId) => Promise<void>;
  onMarkReady: () => Promise<void>;
  onChangeRoom: () => void;
  onBackHome: () => void;
}

export const StudentJoin: React.FC<StudentJoinProps> = ({
  initialRoomCode = '',
  room,
  claimedTeamId,
  sessionSecret,
  errorMessage,
  onSubmitRoomCode,
  onSelectTeam,
  onMarkReady,
  onChangeRoom,
  onBackHome,
}) => {
  const [codeDigits, setCodeDigits] = useState(initialRoomCode.slice(0, 4));
  const [submitting, setSubmitting] = useState(false);

  const mySessionHash = hashSessionSecret(sessionSecret);

  useEffect(() => {
    if (initialRoomCode && initialRoomCode.length === 4 && !room) {
      setCodeDigits(initialRoomCode);
    }
  }, [initialRoomCode, room]);

  const handleDigitPress = (digit: string) => {
    if (codeDigits.length >= 4) return;
    const next = codeDigits + digit;
    setCodeDigits(next);
    if (next.length === 4) {
      setSubmitting(true);
      onSubmitRoomCode(next).finally(() => setSubmitting(false));
    }
  };

  const handleBackspace = () => {
    setCodeDigits((prev) => prev.slice(0, -1));
  };

  // BƯỚC 1: Nhập mã phòng 4 số bằng bàn phím số lớn (không cần gõ bàn phím hệ thống nhỏ)
  if (!room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100 select-none">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-4 border-amber-300 p-6 text-center">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Đổi vai trò</span>
            </button>
            <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-amber-100 text-amber-900">
              Màn hình Học Sinh (iPad)
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black text-slate-800 mb-1">
            Nhập Mã Phòng Trên TV
          </h1>
          <p className="text-sm font-semibold text-slate-500 mb-4">
            Chạm vào 4 chữ số đang chiếu trên màn hình của cô giáo
          </p>

          {/* 4 Ô hiển thị số lớn */}
          <div className="grid grid-cols-4 gap-3 mb-4 max-w-xs mx-auto">
            {[0, 1, 2, 3].map((idx) => {
              const ch = codeDigits[idx] || '';
              return (
                <div
                  key={idx}
                  className={`h-16 rounded-2xl border-3 flex items-center justify-center text-3xl font-black shadow-inner ${
                    ch
                      ? 'bg-amber-50 border-amber-400 text-rose-600'
                      : 'bg-slate-50 border-slate-300 text-slate-400'
                  }`}
                >
                  {ch || '•'}
                </div>
              );
            })}
          </div>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-700 font-bold text-sm">
              {errorMessage}
            </div>
          )}

          {/* Bàn phím số lớn (>= 56px mỗi phím) cho màn hình cảm ứng */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                disabled={submitting}
                onClick={() => handleDigitPress(d)}
                className="min-h-[60px] rounded-2xl bg-sky-50 hover:bg-sky-100 active:scale-95 border-2 border-sky-300 text-2xl font-black text-slate-800 shadow-xs transition cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCodeDigits('')}
              className="min-h-[60px] rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-sm font-extrabold text-slate-600 cursor-pointer"
            >
              Xóa hết
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDigitPress('0')}
              className="min-h-[60px] rounded-2xl bg-sky-50 hover:bg-sky-100 active:scale-95 border-2 border-sky-300 text-2xl font-black text-slate-800 shadow-xs transition cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="min-h-[60px] rounded-2xl bg-rose-50 hover:bg-rose-100 active:scale-95 border-2 border-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
              aria-label="Xóa 1 số"
            >
              <Delete className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // BƯỚC 2 & 3: Chọn đội còn trống (Thỏ / Gấu / Mèo) và bấm nút lớn "SẴN SÀNG"
  const myTeam = claimedTeamId ? room.teams[claimedTeamId] : null;

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 md:p-6 bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100 select-none">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between bg-white/90 px-4 py-2.5 rounded-2xl shadow-sm border-2 border-amber-300">
        <button
          type="button"
          onClick={onChangeRoom}
          className="min-h-[44px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm inline-flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Đổi mã phòng</span>
        </button>

        <div className="text-base md:text-lg font-black text-emerald-800">
          🍎 PHÒNG: <span className="text-rose-600">{room.roomCode}</span>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto my-auto py-4">
        <h1 className="text-2xl md:text-3xl font-black text-center text-slate-800 mb-2">
          {!myTeam
            ? 'Bé Hãy Chạm Chọn Đội Của Mình'
            : myTeam.ready
            ? `${myTeam.name} Đã Sẵn Sàng! Chờ Cô Bắt Đầu Nhé`
            : `Bé Đã Chọn ${myTeam.name} • Hãy Chạm Nút SẴN SÀNG`}
        </h1>

        {errorMessage && (
          <div className="max-w-lg mx-auto mb-4 p-3 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-700 font-bold text-center text-sm">
            {errorMessage}
          </div>
        )}

        {/* 3 Thẻ Đội lớn bằng Màu + Linh vật + Chữ cái mục tiêu */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          {TEAM_IDS.map((id) => {
            const team = room.teams[id];
            const isMine =
              claimedTeamId === id && team.claimedBySessionHash === mySessionHash;
            const isLockedByOther =
              Boolean(team.claimedBySessionHash) &&
              team.claimedBySessionHash !== mySessionHash;
            // Nếu máy của bé đã bấm Sẵn sàng ở đội của mình rồi thì khóa không cho bấm nhảy sang đội khác nữa
            const iAmAlreadyReady = Boolean(myTeam?.ready);
            const isCardDisabled = isLockedByOther || (iAmAlreadyReady && !isMine);

            return (
              <button
                key={id}
                type="button"
                data-testid={`select-team-${id}`}
                disabled={isCardDisabled}
                onClick={() => {
                  if (isCardDisabled || isMine) return;
                  soundService.setRole('student-ipad');
                  soundService.unlockAudio(false);
                  onSelectTeam(id);
                }}
                className={`relative rounded-3xl p-5 border-4 text-center flex flex-col items-center justify-between transition-all min-h-[260px] ${
                  team.bgLightClass
                } ${team.borderClass} ${
                  isMine
                    ? 'ring-4 ring-emerald-500 scale-[1.02] shadow-2xl'
                    : isLockedByOther
                    ? 'opacity-60 grayscale-[25%] cursor-not-allowed'
                    : iAmAlreadyReady
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:scale-[1.01] shadow-lg cursor-pointer'
                }`}
              >
                {isLockedByOther && (
                  <div
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-white text-xs font-extrabold flex items-center gap-1 shadow ${
                      team.ready ? 'bg-emerald-700' : 'bg-slate-800'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{team.ready ? 'Đội bạn đã Sẵn sàng' : 'Đã có đội chọn'}</span>
                  </div>
                )}

                {isMine && (
                  <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center gap-1 shadow">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{team.ready ? 'Đội của bé (Đã Sẵn sàng)' : 'Đội của bé'}</span>
                  </div>
                )}

                <MascotBadge mascot={team.mascot} size="xl" className="mt-2" />

                <div className={`text-2xl md:text-3xl font-black mt-2 ${team.textClass}`}>
                  {team.name}
                </div>

                {/* Hộp hiển thị chữ cái cần tìm của đội */}
                <div className="my-3 inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border-2 border-amber-300 shadow-xs">
                  <span className="text-sm font-extrabold text-slate-700">Tìm chữ</span>
                  <span className="w-11 h-11 rounded-xl bg-amber-100 border-2 border-amber-400 inline-flex items-center justify-center">
                    <svg viewBox="22 20 56 58" className="w-8 h-8">
                      <LetterVectorGlyph
                        letter={team.targetLetter}
                        letterStyle={room.options.letterStyle}
                      />
                    </svg>
                  </span>
                </div>

                <div
                  className={`w-full min-h-[48px] rounded-2xl font-black text-base flex items-center justify-center ${
                    isMine
                      ? 'bg-emerald-600 text-white'
                      : isLockedByOther
                      ? 'bg-slate-300 text-slate-700'
                      : `${team.badgeBgClass} text-white`
                  }`}
                >
                  {isMine
                    ? team.ready
                      ? 'ĐÃ SẴN SÀNG ✓'
                      : 'ĐÃ CHỌN ✓'
                    : isLockedByOther
                    ? team.ready
                      ? 'ĐÃ SẴN SÀNG (KHÓA)'
                      : 'ĐÃ CÓ NGƯỜI CHỌN'
                    : `CHỌN ${team.name.toUpperCase()}`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Nút lớn SẴN SÀNG (Đồng thời kích hoạt quyền phát âm thanh cho Safari iPad) */}
        {myTeam && (
          <div className="mt-6 flex flex-col items-center">
            <button
              type="button"
              data-testid="student-ready-btn"
              onClick={() => {
                soundService.setRole('student-ipad');
                soundService.unlockAudio(true);
                onMarkReady();
              }}
              className={`min-h-[68px] px-10 rounded-3xl font-black text-2xl md:text-3xl shadow-2xl flex items-center gap-3 transition cursor-pointer ${
                myTeam.ready
                  ? 'bg-emerald-600 text-white ring-4 ring-emerald-300'
                  : 'bg-amber-500 hover:bg-amber-600 text-white animate-bounce'
              }`}
            >
              <Volume2 className="w-8 h-8" />
              <span>{myTeam.ready ? 'ĐÃ SẴN SÀNG! CHỜ CÔ BẮT ĐẦU...' : 'CHẠM SẴN SÀNG!'}</span>
            </button>
          </div>
        )}
      </main>

      <footer className="text-center text-xs font-bold text-slate-500">
        Gợi ý: Đặt ngang iPad để nhìn rõ cả 3 cây táo và giỏ của đội mình
      </footer>
    </div>
  );
};
