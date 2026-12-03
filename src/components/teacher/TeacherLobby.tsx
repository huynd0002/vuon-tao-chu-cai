import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Play,
  Volume2,
  Unlock,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Wifi,
  LogOut,
  Music,
  RotateCcw,
} from 'lucide-react';
import { RoomState, TeamId } from '../../types/game';
import { TEAM_IDS } from '../../core/constants';
import { MascotBadge } from '../common/MascotBadge';
import { LetterVectorGlyph } from '../common/AppleSvg';
import { soundService } from '../../services/audio';
import { ConfirmModal } from '../common/ConfirmModal';

interface TeacherLobbyProps {
  room: RoomState;
  onEnterStage: () => void;
  onReleaseTeam: (teamId: TeamId) => void;
  onResetAllTeams: () => void;
  onCreateNewRoom: () => void;
  onToggleLetterStyle: () => void;
  onLogout: () => void;
}

export const TeacherLobby: React.FC<TeacherLobbyProps> = ({
  room,
  onEnterStage,
  onReleaseTeam,
  onResetAllTeams,
  onCreateNewRoom,
  onLogout,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [audioTested, setAudioTested] = useState(false);
  const [bgMusic, setBgMusic] = useState(soundService.isBgMusicEnabled());
  const [releaseTarget, setReleaseTarget] = useState<TeamId | null>(null);

  const studentJoinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?role=student&room=${room.roomCode}`
      : '';

  useEffect(() => {
    // Ở phòng chờ không phát nhạc nền; nhạc chỉ lên từ từ khi cô bấm Bắt đầu 3-2-1
    soundService.stopBgMusic(true);
  }, []);

  useEffect(() => {
    if (!studentJoinUrl) return;
    QRCode.toDataURL(studentJoinUrl, {
      width: 200,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [studentJoinUrl]);

  const handleTestAudio = () => {
    soundService.setRole('teacher-tv');
    soundService.unlockAudio(true);
    setAudioTested(true);
  };

  const openSimulatedStudentTab = (teamId: TeamId) => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?role=student&room=${room.roomCode}&simTeam=${teamId}`;
    window.open(url, `_blank`);
  };

  const readyCount = TEAM_IDS.filter((id) => room.teams[id].ready).length;
  const claimedCount = TEAM_IDS.filter((id) => Boolean(room.teams[id].claimedBySessionHash)).length;

  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-b from-sky-200 via-sky-100 to-emerald-100 p-4 md:p-6">
      {/* Thanh tiêu đề trên cùng */}
      <header className="max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 bg-white/90 backdrop-blur-xs px-5 py-3 rounded-3xl shadow-md border-2 border-amber-300">
        <div className="flex items-center gap-3">
          <span className="text-2xl md:text-3xl font-black text-emerald-800 tracking-tight">
            🍎 VƯỜN TÁO CHỮ CÁI (i • t • c)
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold border border-emerald-300 flex items-center gap-1">
            <Wifi className="w-3.5 h-3.5" />
            Phòng chờ TV Giáo Viên
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTestAudio}
            className={`min-h-[44px] px-4 rounded-xl font-bold text-sm flex items-center gap-1.5 border-2 transition cursor-pointer ${
              audioTested
                ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                : 'bg-amber-100 border-amber-400 text-amber-900 hover:bg-amber-200'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            <span>{audioTested ? 'Đã thử tiếng TV ✓' : 'Thử tiếng TV'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !bgMusic;
              soundService.setRole('teacher-tv');
              soundService.setBgMusicEnabled(next);
              setBgMusic(next);
            }}
            className={`min-h-[44px] px-3.5 rounded-xl font-bold text-sm flex items-center gap-1.5 border-2 transition cursor-pointer ${
              bgMusic
                ? 'bg-sky-600 border-sky-700 text-white'
                : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Music className="w-4 h-4" />
            <span>Nhạc nền: {bgMusic ? 'Bật' : 'Tắt'}</span>
          </button>

          {claimedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                soundService.playResetEffect();
                onResetAllTeams();
              }}
              className="min-h-[44px] px-3.5 rounded-xl font-bold text-sm bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset chọn đội</span>
            </button>
          )}

          <button
            type="button"
            onClick={onCreateNewRoom}
            className="min-h-[44px] px-3.5 rounded-xl font-bold text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Tạo mã phòng mới</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-3 rounded-xl font-bold text-sm text-rose-700 hover:bg-rose-50 flex items-center gap-1 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Thoát</span>
          </button>
        </div>
      </header>

      {/* Nội dung chính: Bên trái Mã phòng + QR, Bên phải 3 Thẻ Đội */}
      <main className="max-w-7xl w-full mx-auto my-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Cột Mã phòng & QR */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 shadow-xl border-4 border-amber-300 flex flex-col items-center justify-between text-center">
          <div>
            <div className="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-1">
              MÃ PHÒNG LỚP HỌC
            </div>
            <div
              data-testid="room-code-display"
              className="text-6xl md:text-7xl font-black tracking-widest text-rose-600 bg-amber-50 px-6 py-3 rounded-3xl border-3 border-amber-300 shadow-inner"
            >
              {room.roomCode}
            </div>
            <p className="text-xs md:text-sm font-semibold text-slate-600 mt-2">
              Mở cùng đường link trên 3 iPad → Chọn <b>Học sinh</b> → Nhập mã{' '}
              <b>{room.roomCode}</b>
            </p>
          </div>

          {qrDataUrl && (
            <div className="my-3 flex flex-col items-center">
              <div className="p-2.5 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
                <img
                  src={qrDataUrl}
                  alt={`Mã QR vào phòng ${room.roomCode}`}
                  className="w-36 h-36 md:w-40 md:h-40"
                />
              </div>
              <span className="text-xs font-bold text-slate-500 mt-1">
                Hoặc quét QR trên iPad để vào thẳng phòng
              </span>
            </div>
          )}

          {/* Hộp công cụ mở nhanh tab iPad giả lập ngay trên laptop để cô/người kiểm thử thử nghiệm */}
          <div className="w-full pt-3 border-t border-slate-200">
            <div className="text-xs font-bold text-slate-500 mb-2">
              Chơi thử nhanh trên cùng máy (Mở tab giả lập iPad):
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {TEAM_IDS.map((id) => {
                const t = room.teams[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openSimulatedStudentTab(id)}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-1 transition cursor-pointer ${t.bgLightClass} ${t.borderClass} ${t.textClass} hover:brightness-95`}
                  >
                    <span>iPad {t.shortName}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cột 3 Thẻ Đội (Đội Thỏ = I, Đội Gấu = T, Đội Mèo = L) */}
        <div className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
            {TEAM_IDS.map((id) => {
              const team = room.teams[id];
              const isClaimed = Boolean(team.claimedBySessionHash);

              return (
                <div
                  key={id}
                  className={`rounded-3xl p-5 border-4 shadow-xl flex flex-col items-center justify-between text-center transition-all ${
                    team.bgLightClass
                  } ${team.borderClass} ${team.ready ? 'ring-4 ring-emerald-400' : ''}`}
                >
                  <div className="flex flex-col items-center">
                    <MascotBadge mascot={team.mascot} size="xl" />
                    <h2 className={`text-2xl font-black mt-2 ${team.textClass}`}>
                      {team.name}
                    </h2>
                    <div className="mt-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-white border-2 border-amber-300 shadow-xs">
                      <span className="text-sm font-extrabold text-slate-700">
                        Tìm chữ:
                      </span>
                      <span className="w-10 h-10 rounded-xl bg-amber-100 border-2 border-amber-400 inline-flex items-center justify-center">
                        <svg viewBox="22 20 56 58" className="w-8 h-8">
                          <LetterVectorGlyph
                            letter={team.targetLetter}
                            letterStyle={room.options.letterStyle}
                          />
                        </svg>
                      </span>
                    </div>
                  </div>

                  {/* Trạng thái kết nối thiết bị */}
                  <div className="my-4 w-full">
                    {!isClaimed ? (
                      <div className="py-3 px-3 rounded-2xl bg-white/80 border-2 border-dashed border-slate-300 text-slate-500 font-bold text-sm">
                        Đang chờ iPad chọn đội...
                      </div>
                    ) : team.ready ? (
                      <div className="py-3 px-3 rounded-2xl bg-emerald-600 text-white font-black text-base shadow-md flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-5 h-5" />
                        <span>ĐÃ SẴN SÀNG!</span>
                      </div>
                    ) : (
                      <div className="py-3 px-3 rounded-2xl bg-amber-200 text-amber-950 font-extrabold text-sm">
                        Đã kết nối • Chờ bé chạm &ldquo;Sẵn sàng&rdquo;
                      </div>
                    )}
                  </div>

                  {/* Nút giải phóng đội nếu cô muốn đổi iPad */}
                  <div className="w-full">
                    {isClaimed ? (
                      <button
                        type="button"
                        onClick={() => setReleaseTarget(id)}
                        className="w-full py-2 px-3 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-extrabold flex items-center justify-center gap-1 transition cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Giải phóng đội (Đổi iPad)</span>
                      </button>
                    ) : (
                      <div className="text-xs font-semibold text-slate-400">
                        Chưa khóa thiết bị
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Khu vực nút Bắt đầu vào Vườn Táo cho cô */}
          <div className="bg-white rounded-3xl p-5 shadow-xl border-4 border-emerald-400 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <div className="text-lg font-black text-slate-800">
                Trạng thái lớp: {claimedCount}/3 iPad đã chọn đội • {readyCount}/3 đội Sẵn sàng
              </div>
              <div className="text-xs md:text-sm font-semibold text-slate-600">
                Bấm <b>VÀO VƯỜN TÁO</b> để mở màn hình 3 cây táo và 3 rổ; vào trong sân cô bấm <b>Bắt đầu 3..2..1</b> để tính giờ chơi.
              </div>
            </div>

            <button
              type="button"
              data-testid="teacher-start-btn"
              onClick={() => {
                soundService.setRole('teacher-tv');
                soundService.unlockAudio(false);
                onEnterStage();
              }}
              className="min-h-[64px] px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-black text-2xl shadow-xl flex items-center gap-3 transition cursor-pointer shrink-0"
            >
              <Play className="w-8 h-8 fill-current" />
              <span>VÀO VƯỜN TÁO →</span>
            </button>
          </div>
        </div>
      </main>

      <footer className="max-w-7xl w-full mx-auto text-center text-xs font-bold text-slate-500">
        Vườn táo chữ cái • 30 quả (10 chữ i, 10 chữ t, 10 chữ c) trộn đều trên 3 cây
      </footer>

      <ConfirmModal
        open={releaseTarget !== null}
        title="Giải phóng đội để đổi iPad?"
        description={
          releaseTarget
            ? `Thiết bị đang giữ ${room.teams[releaseTarget].name} sẽ bị ngắt để iPad mới có thể chọn đội này.`
            : ''
        }
        confirmLabel="Giải phóng ngay"
        danger
        onConfirm={() => {
          if (releaseTarget) onReleaseTeam(releaseTarget);
          setReleaseTarget(null);
        }}
        onCancel={() => setReleaseTarget(null)}
      />
    </div>
  );
};
