import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Music,
  Unlock,
  StopCircle,
  Sparkles,
  ExternalLink,
  Trophy,
  Crown,
  Settings,
  X,
  Wifi,
} from 'lucide-react';
import {
  HarvestEvent,
  LetterTarget,
  RoomState,
  TeamId,
  TeamState,
  TreeIndex,
} from '../../types/game';
import { TEAM_IDS, TREE_APPLE_SLOTS } from '../../core/constants';
import { TreeSvg } from '../common/TreeSvg';
import { BasketSvg, BASKET_INTERIOR_SLOTS } from '../common/BasketSvg';
import { AppleSvg, LetterVectorGlyph } from '../common/AppleSvg';
import { MascotBadge } from '../common/MascotBadge';
import { ConfirmModal } from '../common/ConfirmModal';
import { OrchardAmbientVfx } from '../common/OrchardAmbientVfx';
import { soundService } from '../../services/audio';
import { ConnectionState } from '../../services/sync/types';
import { getAssetUrl } from '../../core/assetUrl';

interface FlyingAppleAnim {
  key: string;
  appleId: string;
  letter: LetterTarget;
  teamId: TeamId;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface TeacherStageProps {
  room: RoomState;
  connectionState: ConnectionState;
  onStartCountdown: () => void;
  onPause: () => void;
  onResume: () => void;
  onResetRound: (startImmediately: boolean, resetTeamClaims?: boolean) => void;
  onEndRoom: () => void;
  onReleaseTeam: (teamId: TeamId) => void;
  onToggleLetterStyle: () => void;
  onToggleReduceMotion: () => void;
}

export const TeacherStage: React.FC<TeacherStageProps> = ({
  room,
  connectionState,
  onStartCountdown,
  onPause,
  onResume,
  onResetRound,
  onEndRoom,
  onReleaseTeam,
  onToggleReduceMotion,
}) => {
  const orchardBgUrl = getAssetUrl('orchard-bg.jpg');
  const [menuOpen, setMenuOpen] = useState(false);
  const [muted, setMuted] = useState(soundService.isMuted());
  const [bgMusic, setBgMusic] = useState(soundService.isBgMusicEnabled());
  const [countdownNum, setCountdownNum] = useState<number | null>(null);
  const [flyingApples, setFlyingApples] = useState<FlyingAppleAnim[]>([]);
  const [showPodiumModal, setShowPodiumModal] = useState(false);
  const [pulseTeams, setPulseTeams] = useState<Record<TeamId, boolean>>({
    team_1: false,
    team_2: false,
    team_3: false,
  });

  // Hộp thoại xác nhận thao tác xóa tiến độ
  const [confirmAction, setConfirmAction] = useState<
    null | { type: 'reset_all' | 'end' | 'release'; teamId?: TeamId }
  >(null);

  const lastPlayedSeqRef = useRef<number>(room.lastEventSequence);
  const currentRoundIdRef = useRef<string>(room.roundId);
  const completedAnnouncedRef = useRef<Record<TeamId, boolean>>({
    team_1: room.teams.team_1.completed,
    team_2: room.teams.team_2.completed,
    team_3: room.teams.team_3.completed,
  });
  const allFinishedAnnouncedRef = useRef<boolean>(room.status === 'finished');

  const treeContainerRefs = useRef<Record<TreeIndex, HTMLDivElement | null>>({
    0: null,
    1: null,
    2: null,
  });
  const basketRefs = useRef<Record<TeamId, HTMLDivElement | null>>({
    team_1: null,
    team_2: null,
    team_3: null,
  });

  useEffect(() => {
    soundService.setRole('teacher-tv');
    return () => {
      soundService.stopBgMusic(true);
    };
  }, []);

  // Điều khiển nhạc nền theo trạng thái lượt chơi: chỉ lên từ từ (fade-in 3s) khi đếm ngược 3-2-1 và phát suốt lúc chơi
  const prevStatusForMusicRef = useRef<string>(room.status);
  useEffect(() => {
    const prev = prevStatusForMusicRef.current;
    prevStatusForMusicRef.current = room.status;

    if (room.status === 'countdown') {
      soundService.fadeInBgMusic(3000, true);
    } else if (room.status === 'playing') {
      // Nếu vừa tiếp tục từ tạm dừng hoặc tải lại giữa chừng (không phải nối tiếp từ countdown đang chạy)
      if (prev !== 'countdown') {
        soundService.fadeInBgMusic(900, false);
      }
    } else if (room.status === 'waiting' || room.status === 'staging') {
      soundService.stopBgMusic(true);
    } else if (room.status === 'paused' || room.status === 'paused_by_disconnect') {
      soundService.stopBgMusic(false);
    }
  }, [room.status]);

  // Reset tracker khi sang round mới
  useEffect(() => {
    if (room.roundId !== currentRoundIdRef.current) {
      currentRoundIdRef.current = room.roundId;
      lastPlayedSeqRef.current = 0;
      completedAnnouncedRef.current = {
        team_1: false,
        team_2: false,
        team_3: false,
      };
      allFinishedAnnouncedRef.current = false;
      setFlyingApples([]);
      setShowPodiumModal(false);
      setMenuOpen(false);
    }
  }, [room.roundId]);

  // Yêu cầu 5: Chỉ đếm 3 . 2 . 1 không hiển thị chữ gì hết
  useEffect(() => {
    if (room.status !== 'countdown' || !room.countdownEndsAt) {
      setCountdownNum(null);
      return;
    }

    let lastSpoken: number | null = null;
    const tick = () => {
      const remainMs = (room.countdownEndsAt || 0) - Date.now();
      if (remainMs <= 0) {
        setCountdownNum(null);
        return;
      }
      const sec = Math.min(3, Math.max(1, Math.ceil(remainMs / 1000)));
      setCountdownNum(sec);
      if (sec !== lastSpoken && sec >= 1 && sec <= 3) {
        lastSpoken = sec;
        soundService.playCountdownTick(false);
      }
    };

    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [room.status, room.countdownEndsAt]);

  // Yêu cầu 1: Lắng nghe sự kiện thu hoạch mới để phát hoạt cảnh quả táo rơi từ vị trí trên cây vào đúng vị trí trong lòng giỏ
  useEffect(() => {
    const newEvents = room.recentEvents.filter(
      (ev) => ev.roundId === room.roundId && ev.sequence > lastPlayedSeqRef.current
    );

    if (newEvents.length === 0) return;

    const maxSeq = Math.max(...newEvents.map((e) => e.sequence));
    lastPlayedSeqRef.current = maxSeq;

    const eventsToAnimate = newEvents.slice(-4);

    eventsToAnimate.forEach((ev) => {
      triggerFlyingAppleAnimation(ev);
      soundService.playHarvestCorrect(ev.letter);
    });
  }, [room.recentEvents, room.roundId]);

  // Kiểm tra đội hoàn thành 10/10 hoặc cả lớp hoàn thành 30/30
  useEffect(() => {
    for (const id of TEAM_IDS) {
      const team = room.teams[id];
      if (team.completed && !completedAnnouncedRef.current[id]) {
        completedAnnouncedRef.current[id] = true;
        soundService.playTeamCompleted();
        if (!room.options.reduceMotion) {
          const originX = id === 'team_1' ? 0.2 : id === 'team_2' ? 0.5 : 0.8;
          confetti({
            particleCount: 40,
            spread: 60,
            origin: { x: originX, y: 0.72 },
          });
        }
      }
    }

    const allDone = TEAM_IDS.every((id) => room.teams[id].completed);
    if (allDone && !allFinishedAnnouncedRef.current) {
      allFinishedAnnouncedRef.current = true;
      setTimeout(() => {
        soundService.playAllCompletedFanfare();
        if (!room.options.reduceMotion) {
          confetti({
            particleCount: 95,
            spread: 100,
            origin: { x: 0.5, y: 0.45 },
          });
        }
      }, 400);
    }
  }, [room.teams, room.options.reduceMotion]);

  // Bắn pháo hoa nhiều đợt rực rỡ khi cô mở Bục Chiến Thắng (1 - 2 - 3)
  useEffect(() => {
    if (!showPodiumModal || room.options.reduceMotion) return;

    const firePodium = (x: number, y: number, count: number) => {
      confetti({
        particleCount: count,
        spread: 85,
        startVelocity: 42,
        origin: { x, y },
        colors: ['#facc15', '#f43f5e', '#38bdf8', '#a855f7', '#4ade80'],
      });
    };

    // Đồng bộ pháo hoa theo nhịp trồi lên của Bục 3 -> 2 -> Quán Quân 1
    const t1 = setTimeout(() => firePodium(0.25, 0.55, 35), 460);
    const t2 = setTimeout(() => firePodium(0.75, 0.55, 35), 620);
    const t3 = setTimeout(() => firePodium(0.5, 0.42, 85), 860);
    const t4 = setTimeout(() => {
      firePodium(0.3, 0.45, 45);
      firePodium(0.7, 0.45, 45);
    }, 1450);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [showPodiumModal, room.options.reduceMotion]);

  const triggerFlyingAppleAnimation = (ev: HarvestEvent) => {
    if (room.options.reduceMotion) {
      setPulseTeams((prev) => ({ ...prev, [ev.teamId]: true }));
      setTimeout(() => {
        setPulseTeams((prev) => ({ ...prev, [ev.teamId]: false }));
      }, 450);
      return;
    }

    const treeEl = treeContainerRefs.current[ev.treeIndex];
    const basketEl = basketRefs.current[ev.teamId];

    if (!treeEl || !basketEl) return;

    const treeRect = treeEl.getBoundingClientRect();
    const basketRect = basketEl.getBoundingClientRect();

    // Tính chính xác tọa độ của quả táo trên tán cây (tán lá nằm trong inset-x-[3%] top-[1%] bottom-[25%])
    const slot = TREE_APPLE_SLOTS[ev.slotIndex] || TREE_APPLE_SLOTS[0];
    const canopyLeft = treeRect.left + treeRect.width * 0.03;
    const canopyTop = treeRect.top + treeRect.height * 0.01;
    const canopyWidth = treeRect.width * 0.94;
    const canopyHeight = treeRect.height * 0.74;

    const startX = canopyLeft + (canopyWidth * slot.xPercent) / 100 - 30;
    const startY = canopyTop + (canopyHeight * slot.yPercent) / 100 - 30;

    // Tính chính xác vị trí ô của quả táo vừa rơi vào trong lòng giỏ (0..9)
    const teamApples = room.apples
      .filter((a) => a.harvestedBy === ev.teamId)
      .sort((a, b) => (a.harvestSequence || 0) - (b.harvestSequence || 0));
    const idxInBasket = Math.max(
      0,
      teamApples.findIndex((a) => a.id === ev.appleId)
    );
    const basketSlot =
      BASKET_INTERIOR_SLOTS[idxInBasket] || BASKET_INTERIOR_SLOTS[0];

    const endX =
      basketRect.left + (basketRect.width * basketSlot.xPercent) / 100 - 27;
    const endY =
      basketRect.top + (basketRect.height * basketSlot.yPercent) / 100 - 27;

    const animKey = `${ev.roundId}_${ev.sequence}`;
    const animItem: FlyingAppleAnim = {
      key: animKey,
      appleId: ev.appleId,
      letter: ev.letter,
      teamId: ev.teamId,
      startX,
      startY,
      endX,
      endY,
    };

    setFlyingApples((prev) => [...prev, animItem]);

    // Kích hoạt giỏ nhún đàn hồi đúng khoảnh khắc quả táo đáp nhẹ vào lòng giỏ (sau 1240ms bay êm ái)
    setTimeout(() => {
      setPulseTeams((prev) => ({ ...prev, [ev.teamId]: true }));
      setTimeout(() => {
        setPulseTeams((prev) => ({ ...prev, [ev.teamId]: false }));
      }, 520);
    }, 1240);

    // Thời gian bay chậm rãi & mượt mà 1320ms để cả lớp nhìn rõ quỹ đạo quả táo từ cây đáp gọn vào giỏ
    setTimeout(() => {
      setFlyingApples((prev) => prev.filter((item) => item.key !== animKey));
    }, 1320);
  };

  const toggleMute = () => {
    const next = !muted;
    soundService.setMuted(next);
    setMuted(next);
  };

  const toggleBgMusic = () => {
    const next = !bgMusic;
    soundService.setBgMusicEnabled(next);
    setBgMusic(next);
  };

  const openSimulatedStudentTab = (teamId: TeamId) => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?role=student&room=${room.roomCode}&simTeam=${teamId}`;
    window.open(url, `_blank`);
  };

  // Danh sách các appleId đang bay trên không trung (ẩn tạm trong lòng giỏ cho tới khi quả bay đáp xuống giỏ!)
  const inFlightAppleIds = useMemo(
    () => new Set(flyingApples.map((item) => item.appleId)),
    [flyingApples]
  );

  // Tính bảng xếp hạng 1 - 2 - 3 dựa trên thứ tự hoàn thành
  const rankedTeams: TeamState[] = useMemo(() => {
    const list = TEAM_IDS.map((id) => room.teams[id]);
    return [...list].sort((a, b) => {
      if (a.completed && b.completed) {
        const rA = a.completedRank ?? 99;
        const rB = b.completedRank ?? 99;
        if (rA !== rB) return rA - rB;
        return (a.completedAt ?? 0) - (b.completedAt ?? 0);
      }
      if (a.completed !== b.completed) {
        return a.completed ? -1 : 1;
      }
      return b.score - a.score;
    });
  }, [room.teams]);

  const allTeamsCompleted = TEAM_IDS.every((id) => room.teams[id].completed);

  return (
    <div
      style={{
        backgroundImage: `url("${orchardBgUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center bottom',
      }}
      className="relative h-[100dvh] max-h-[100dvh] w-full overflow-hidden flex flex-col justify-between bg-sky-200 select-none"
    >
      {/* Cảnh nền vườn sinh động nhẹ (tia nắng, mây trôi, bướm bay) */}
      <OrchardAmbientVfx reduceMotion={room.options.reduceMotion} />

      {/* Thanh trên cùng gọn gàng: luôn nằm ở z-50 để nút Menu & Bảng xếp hạng luôn bấm được mọi lúc */}
      <header className="relative z-50 max-w-[1600px] w-full mx-auto px-3 pt-2 flex items-center justify-between gap-2">
        {/* Góc trái: Mã phòng & Hiệu ứng báo hiệu tình trạng kết nối của Máy Cô và 3 Máy Học Sinh */}
        <div className="flex flex-wrap items-center gap-2 bg-white/95 px-3.5 py-1.5 rounded-2xl shadow-md border-2 border-amber-300">
          <span className="text-base md:text-xl font-black text-emerald-800">
            🍎 Mã phòng: <b className="text-rose-600">{room.roomCode}</b>
          </span>

          {/* Đèn hiệu kết nối Máy Cô */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black border ${
              connectionState === 'connected'
                ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                : 'bg-amber-100 border-amber-400 text-amber-900 animate-pulse'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                connectionState === 'connected'
                  ? 'bg-emerald-500 animate-ping'
                  : 'bg-amber-500'
              }`}
            />
            <span>Máy Cô</span>
          </span>

          {/* Đèn hiệu kết nối từng Máy Học Sinh (Đội Thỏ, Đội Gấu, Đội Mèo) */}
          <div className="flex items-center gap-1.5">
            {TEAM_IDS.map((id) => {
              const t = room.teams[id];
              const isOnline = Boolean(t.claimedBySessionHash) && t.connected;
              return (
                <span
                  key={id}
                  title={
                    isOnline
                      ? `Máy ${t.name} đang kết nối`
                      : `Máy ${t.name} chưa kết nối`
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold border transition ${
                    isOnline
                      ? `${t.bgLightClass} ${t.borderClass} ${t.textClass}`
                      : 'bg-slate-100 border-slate-300 text-slate-400'
                  }`}
                >
                  <span className="relative flex h-2.5 w-2.5">
                    {isOnline && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                        isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                  </span>
                  <span>
                    {t.shortName} ({t.targetLetter})
                  </span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Góc phải: Nút Bảng xếp hạng (khi hoàn thành) + Nút MENU TÙY CHỌN duy nhất nằm ở góc */}
        <div className="flex items-center gap-2">
          {(allTeamsCompleted || room.status === 'finished') && (
            <button
              type="button"
              data-testid="teacher-leaderboard-btn"
              onClick={() => {
                soundService.playAllCompletedFanfare();
                setShowPodiumModal(true);
              }}
              className="min-h-[44px] px-4 py-1.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-105 active:scale-95 text-slate-950 font-black text-xs md:text-sm border-2 border-white shadow-[0_0_20px_rgba(250,204,21,0.9)] flex items-center gap-1.5 animate-bounce cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-950" />
              <span>🏆 BẢNG XẾP HẠNG (1-2-3)</span>
            </button>
          )}

          {/* Yêu cầu 5: Đưa tất cả tùy chọn vào 1 Button Menu nằm ở góc phải */}
          <div className="relative">
            <button
              type="button"
              data-testid="teacher-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="min-h-[44px] px-4 py-1.5 rounded-2xl bg-white/95 hover:bg-white text-slate-800 font-black text-sm border-2 border-amber-300 shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              {menuOpen ? (
                <X className="w-5 h-5 text-rose-600" />
              ) : (
                <Settings className="w-5 h-5 text-emerald-700" />
              )}
              <span>Menu</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-3xl shadow-2xl border-4 border-amber-300 p-4 z-50 space-y-2.5 animate-bounce-pop">
                <div className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
                  Điều khiển & Tùy chọn của Cô
                </div>

                {/* Tạm dừng / Tiếp tục */}
                {room.status === 'playing' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onPause();
                    }}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Tạm dừng trò chơi</span>
                  </button>
                ) : room.status === 'paused' ||
                  room.status === 'paused_by_disconnect' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onResume();
                    }}
                    className="w-full min-h-[44px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Tiếp tục chơi</span>
                  </button>
                ) : null}

                {/* Reset chơi lại & chọn lại đội */}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmAction({ type: 'reset_all' });
                  }}
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-black text-sm flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset (Chọn lại đội)</span>
                </button>

                {/* Bật/Tắt âm hiệu ứng */}
                <button
                  type="button"
                  onClick={toggleMute}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {muted ? (
                      <VolumeX className="w-4 h-4 text-rose-600" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-emerald-700" />
                    )}
                    <span>Âm hiệu ứng</span>
                  </span>
                  <span className="text-xs font-black">
                    {muted ? 'Đang tắt' : 'Đang bật'}
                  </span>
                </button>

                {/* Bật/Tắt nhạc nền */}
                <button
                  type="button"
                  onClick={toggleBgMusic}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-sky-600" />
                    <span>Nhạc nền</span>
                  </span>
                  <span className="text-xs font-black">
                    {bgMusic ? 'Đang bật' : 'Đang tắt'}
                  </span>
                </button>

                {/* Giảm chuyển động */}
                <button
                  type="button"
                  onClick={onToggleReduceMotion}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <span>Giảm chuyển động</span>
                  </span>
                  <span className="text-xs font-black">
                    {room.options.reduceMotion ? 'Bật' : 'Tắt'}
                  </span>
                </button>

                {/* Giải phóng từng đội nếu cần đổi iPad */}
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-[11px] font-bold text-slate-400 mb-1.5">
                    Mở tab iPad thử / Đổi thiết bị:
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TEAM_IDS.map((id) => {
                      const t = room.teams[id];
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => openSimulatedStudentTab(id)}
                          className={`py-1.5 px-2 rounded-xl text-xs font-extrabold border flex items-center justify-center gap-0.5 cursor-pointer ${t.bgLightClass} ${t.borderClass} ${t.textClass}`}
                        >
                          <span>{t.shortName}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      );
                    })}
                  </div>

                  {TEAM_IDS.some((id) => room.teams[id].claimedBySessionHash) && (
                    <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                      {TEAM_IDS.map((id) => {
                        const t = room.teams[id];
                        if (!t.claimedBySessionHash) return <div key={id} />;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              setConfirmAction({ type: 'release', teamId: id });
                            }}
                            className="py-1 px-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold flex items-center justify-center gap-0.5 cursor-pointer"
                          >
                            <Unlock className="w-2.5 h-2.5" />
                            <span>Nhả {t.shortName}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Kết thúc lượt chơi */}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmAction({ type: 'end' });
                  }}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <StopCircle className="w-4 h-4" />
                  <span>Kết thúc & Xem Xếp Hạng</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* KHU VỰC 3 CÂY TÁO TO LỚN CÂN XỨNG TRÊN NỀN VƯỜN (Các quả nằm rời rạc không che khuất nhau) */}
      <section className="relative z-10 max-w-[1640px] w-full mx-auto px-1 md:px-3 my-auto grid grid-cols-3 gap-1 md:gap-4 items-end">
        {([0, 1, 2] as TreeIndex[]).map((treeIdx) => {
          const treeApples = room.apples.filter((a) => a.treeIndex === treeIdx);
          return (
            <div
              key={treeIdx}
              ref={(el) => {
                treeContainerRefs.current[treeIdx] = el;
              }}
              className="w-full"
            >
              <TreeSvg
                treeIndex={treeIdx}
                label={`Cây táo ${treeIdx + 1}`}
                apples={treeApples}
                letterStyle={room.options.letterStyle}
                reduceMotion={room.options.reduceMotion}
                interactive={false}
              />
            </div>
          );
        })}
      </section>

      {/* KHU VỰC 3 RỔ MÂY 3/4 RỖNG LÒNG CỦA 3 ĐỘI */}
      <section className="relative z-20 w-full pt-0.5 pb-2 px-3">
        <div className="max-w-[1520px] w-full mx-auto grid grid-cols-3 gap-2 md:gap-6 items-end">
          {TEAM_IDS.map((teamId) => {
            const team = room.teams[teamId];
            // Ẩn tạm quả táo đang bay trên không trung cho đến khi đáp vào lòng giỏ
            const teamApples = room.apples
              .filter(
                (a) => a.harvestedBy === teamId && !inFlightAppleIds.has(a.id)
              )
              .sort((a, b) => (a.harvestSequence || 0) - (b.harvestSequence || 0));

            return (
              <div key={teamId} className="flex flex-col items-center">
                <BasketSvg
                  team={team}
                  harvestedApples={teamApples}
                  letterStyle={room.options.letterStyle}
                  isPulseScore={pulseTeams[teamId]}
                  reduceMotion={room.options.reduceMotion}
                  basketRef={(el) => {
                    basketRefs.current[teamId] = el;
                  }}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Yêu cầu 5: Button Bắt đầu nằm chính giữa màn hình khi ở trạng thái chuẩn bị ('staging') */}
      {room.status === 'staging' && (
        <div className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] flex items-center justify-center p-4">
          <button
            type="button"
            data-testid="teacher-center-start-btn"
            onClick={() => {
              soundService.setRole('teacher-tv');
              soundService.unlockAudio(false);
              soundService.fadeInBgMusic(3000, true);
              onStartCountdown();
            }}
            className="min-h-[84px] px-12 py-5 rounded-full bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 active:scale-95 text-white font-black text-3xl md:text-4xl border-6 border-white shadow-[0_15px_50px_rgba(5,150,105,0.75)] flex items-center gap-4 animate-bounce cursor-pointer"
          >
            <Play className="w-11 h-11 fill-current" />
            <span>BẮT ĐẦU</span>
          </button>
        </div>
      )}

      {/* Yêu cầu 1: LỚP HOẠT CẢNH QUẢ TÁO RƠI THEO ĐƯỜNG CONG TỪ TRÊN CÂY VÀO ĐÚNG VỊ TRÍ LÒNG GIỎ TRÊN TV */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        {flyingApples.map((item) => (
          <FlyingAppleSprite
            key={item.key}
            item={item}
            letterStyle={room.options.letterStyle}
          />
        ))}
      </div>

      {/* Yêu cầu 5: OVERLAY ĐẾM NGƯỢC CHỈ HIỂN THỊ SỐ 3 . 2 . 1 Ở CHÍNH GIỮA, KHÔNG HIỂN THỊ CHỮ GÌ HẾT */}
      {room.status === 'countdown' && countdownNum !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center">
          <div className="w-52 h-52 md:w-64 md:h-64 rounded-full bg-rose-600 border-8 border-amber-300 shadow-[0_0_70px_rgba(251,191,36,0.9)] flex items-center justify-center text-white text-9xl md:text-[10rem] font-black animate-bounce">
            {countdownNum}
          </div>
        </div>
      )}

      {/* OVERLAY TẠM DỪNG HOẶC MẤT KẾT NỐI CÔ */}
      {(room.status === 'paused' || room.status === 'paused_by_disconnect') && (
        <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 text-center shadow-2xl border-4 border-amber-400">
            <h2 className="text-3xl font-black text-slate-800 mb-2">
              {room.status === 'paused_by_disconnect'
                ? 'Tạm Dừng Do Gián Đoạn Kết Nối'
                : 'Trò Chơi Đang Tạm Dừng'}
            </h2>
            <p className="text-slate-600 font-semibold mb-6">
              Mọi thao tác hái táo trên iPad của học sinh đang được khóa tạm thời. Số quả trong rổ của các đội được giữ nguyên.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={onResume}
                className="min-h-[56px] px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xl shadow-lg flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-6 h-6 fill-current" />
                <span>Tiếp Tục Ngay</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction({ type: 'reset_all' })}
                className="min-h-[56px] px-6 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-base cursor-pointer"
              >
                Reset (Chọn lại đội)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Yêu cầu 8: BẢNG XẾP HẠNG BỤC CHIẾN THẮNG 1 - 2 - 3 KHI CÔ BẤM NÚT "BẢNG XẾP HẠNG" */}
      {showPodiumModal && (
        <div className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-amber-50 via-white to-sky-50 rounded-3xl max-w-4xl w-full p-6 md:p-8 text-center shadow-[0_0_70px_rgba(250,204,21,0.85)] border-4 border-amber-400 animate-bounce-pop">
            <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-amber-200 border-2 border-amber-400 text-amber-950 font-black text-sm md:text-base mb-2 shadow-xs">
              <Trophy className="w-5 h-5 text-amber-700" />
              <span>BẢNG XẾP HẠNG CHIẾN THẮNG • VƯỜN TÁO CHỮ CÁI</span>
              <Trophy className="w-5 h-5 text-amber-700" />
            </div>

            <h2 className="text-3xl md:text-4xl font-black text-emerald-900 mb-6">
              Chúc Mừng Cả 3 Đội Đã Hoàn Thành Xuất Sắc!
            </h2>

            {/* BỤC CHIẾN THẮNG 3 BẬC: Hạng 2 (Bên trái) - Hạng 1 (Chính giữa cao nhất) - Hạng 3 (Bên phải) */}
            <div className="grid grid-cols-3 gap-3 md:gap-6 items-end max-w-3xl mx-auto mt-4 mb-8 pt-6">
              {rankedTeams[1] && (
                <PodiumColumn
                  team={rankedTeams[1]}
                  place={2}
                  podiumHeightClass="h-36 md:h-44"
                  podiumBgClass="bg-gradient-to-b from-slate-200 to-slate-400 border-slate-400"
                  medalLabel="HẠNG 2 🥈"
                  letterStyle={room.options.letterStyle}
                />
              )}

              {rankedTeams[0] && (
                <PodiumColumn
                  team={rankedTeams[0]}
                  place={1}
                  podiumHeightClass="h-48 md:h-60"
                  podiumBgClass="bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 border-amber-600"
                  medalLabel="QUÁN QUÂN 🥇"
                  letterStyle={room.options.letterStyle}
                  isFirst
                />
              )}

              {rankedTeams[2] && (
                <PodiumColumn
                  team={rankedTeams[2]}
                  place={3}
                  podiumHeightClass="h-28 md:h-36"
                  podiumBgClass="bg-gradient-to-b from-amber-200 to-amber-700/80 border-amber-700"
                  medalLabel="HẠNG 3 🥉"
                  letterStyle={room.options.letterStyle}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setShowPodiumModal(false)}
                className="min-h-[54px] px-7 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-lg cursor-pointer"
              >
                Xem Lại Vườn Táo & Đếm Giỏ
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowPodiumModal(false);
                  onResetRound(false, true);
                }}
                className="min-h-[54px] px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xl shadow-lg flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-6 h-6" />
                <span>Reset Chơi Lại & Chọn Lại Đội</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hộp thoại xác nhận thao tác của cô */}
      <ConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction?.type === 'reset_all'
            ? 'Reset trò chơi & Chọn lại đội?'
            : confirmAction?.type === 'end'
            ? 'Kết thúc lượt chơi hiện tại?'
            : 'Giải phóng đội để đổi iPad?'
        }
        description={
          confirmAction?.type === 'reset_all'
            ? 'Hệ thống sẽ tạo 30 quả táo mới (10 i, 10 t, 10 c), đặt 3 rổ về 0/10 và mở khóa để 3 máy học sinh chọn lại đội từ đầu.'
            : confirmAction?.type === 'end'
            ? 'Trò chơi sẽ kết thúc để cô mở Bảng xếp hạng bục chiến thắng 1 - 2 - 3.'
            : confirmAction?.teamId
            ? `Thiết bị đang điều khiển ${room.teams[confirmAction.teamId].name} sẽ được tách ra để iPad mới kết nối vào.`
            : ''
        }
        confirmLabel="Xác nhận"
        danger={confirmAction?.type !== 'reset_all'}
        onConfirm={() => {
          if (!confirmAction) return;
          if (confirmAction.type === 'reset_all') {
            soundService.playResetEffect();
            onResetRound(false, true);
          } else if (confirmAction.type === 'end') {
            onEndRoom();
            setShowPodiumModal(true);
          } else if (confirmAction.type === 'release' && confirmAction.teamId) {
            onReleaseTeam(confirmAction.teamId);
          }
          setConfirmAction(null);
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};

const PodiumColumn: React.FC<{
  team: TeamState;
  place: 1 | 2 | 3;
  podiumHeightClass: string;
  podiumBgClass: string;
  medalLabel: string;
  letterStyle: RoomState['options']['letterStyle'];
  isFirst?: boolean;
}> = ({
  team,
  place,
  podiumHeightClass,
  podiumBgClass,
  medalLabel,
  letterStyle,
  isFirst = false,
}) => {
  // Thứ tự trồi lên kịch tính: Hạng 3 (120ms) -> Hạng 2 (420ms) -> Quán Quân Hạng 1 (760ms)
  const riseDelay = place === 3 ? '120ms' : place === 2 ? '420ms' : '760ms';

  return (
    <div
      style={{ animationDelay: riseDelay }}
      className="animate-podium-rise flex flex-col items-center"
    >
      <div className="relative flex flex-col items-center mb-3">
        {/* Ánh hào quang vàng xoay nhẹ phía sau Quán Quân */}
        {isFirst && (
          <div
            className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-36 h-36 opacity-50"
            aria-hidden="true"
          >
            <svg viewBox="0 0 120 120" className="w-full h-full animate-sun-spin">
              {Array.from({ length: 10 }).map((_, idx) => (
                <polygon
                  key={idx}
                  points="60,60 55,6 65,6"
                  fill="#facc15"
                  transform={`rotate(${idx * 36} 60 60)`}
                />
              ))}
            </svg>
          </div>
        )}
        {isFirst && (
          <Crown className="relative z-10 w-10 h-10 text-amber-500 fill-amber-400 -mb-2 animate-bounce drop-shadow" />
        )}
        <div className="relative z-10">
          <MascotBadge mascot={team.mascot} size={isFirst ? 'xl' : 'lg'} />
        </div>
        <div className={`relative z-10 text-xl md:text-2xl font-black mt-1.5 ${team.textClass}`}>
          {team.name}
        </div>
        <div className="relative z-10 mt-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-xl bg-white border-2 border-amber-300 shadow-2xs">
          <span className="w-6 h-6 inline-flex items-center justify-center">
            <svg viewBox="22 20 56 58" className="w-5 h-5">
              <LetterVectorGlyph letter={team.targetLetter} letterStyle={letterStyle} />
            </svg>
          </span>
          <span className="font-black text-slate-800 text-sm md:text-base">
            {team.score}/10 🍎
          </span>
        </div>
      </div>

      <div
        className={`relative z-10 w-full ${podiumHeightClass} ${podiumBgClass} rounded-t-3xl border-4 border-b-8 shadow-2xl flex flex-col items-center justify-between p-3 text-slate-950`}
      >
        <span className="px-3 py-1 rounded-full bg-white/90 font-black text-xs md:text-sm shadow">
          {medalLabel}
        </span>
        <span className="text-5xl md:text-7xl font-black opacity-85 drop-shadow-xs">
          {place}
        </span>
      </div>
    </div>
  );
};

/**
 * Hoạt cảnh quả táo rời cành và bay theo đường cong Bezier bậc 2 thật sự bằng requestAnimationFrame (60fps, 1280ms):
 * - Giai đoạn đầu: nhấc nhẹ lên khỏi tán lá kèm 3 chiếc lá xanh rơi xoay.
 * - Giai đoạn giữa: lượn vòng cung êm ái (easeInOutCubic) kèm vệt sao vàng mềm mại.
 * - Giai đoạn cuối: đáp gọn gàng vào đúng ô trong lòng giỏ của đội.
 */
const FlyingAppleSprite: React.FC<{
  item: FlyingAppleAnim;
  letterStyle: RoomState['options']['letterStyle'];
}> = ({ item, letterStyle }) => {
  const elRef = useRef<HTMLDivElement | null>(null);

  const midX = (item.startX + item.endX) / 2;
  const peakY = Math.min(item.startY, item.endY) - 115;

  // Rải 6 điểm bụi sao nhẹ nhàng dọc đường cong đồng bộ với thời gian bay 1280ms
  const trailPoints = useMemo(() => {
    const steps = [0.14, 0.28, 0.44, 0.6, 0.76, 0.89];
    return steps.map((t, idx) => {
      const inv = 1 - t;
      const px = inv * inv * item.startX + 2 * inv * t * midX + t * t * item.endX + 28;
      const py = inv * inv * item.startY + 2 * inv * t * peakY + t * t * item.endY + 28;
      return {
        x: px,
        y: py,
        delay: `${Math.round(t * 960)}ms`,
        size: idx % 2 === 0 ? 16 : 12,
      };
    });
  }, [item.startX, item.startY, item.endX, item.endY, midX, peakY]);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const DURATION_MS = 1280;
    let rafId = 0;
    const startTs = performance.now();

    // Đường cong mượt easeInOutCubic (chậm lúc rời cành -> lướt êm giữa cung -> hạ cánh dịu vào giỏ)
    const easeInOutCubic = (x: number) =>
      x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const tick = (now: number) => {
      const rawT = Math.min(1, Math.max(0, (now - startTs) / DURATION_MS));
      const u = easeInOutCubic(rawT);
      const inv = 1 - u;

      // Tọa độ đường cong parabol Bezier bậc 2
      const x = inv * inv * item.startX + 2 * inv * u * midX + u * u * item.endX;
      const y = inv * inv * item.startY + 2 * inv * u * peakY + u * u * item.endY;

      // Phóng nhẹ khi nhấc khỏi cây rồi thu gọn dần vừa khít ô trong lòng giỏ
      const arcBoost = Math.sin(rawT * Math.PI) * 0.24;
      const baseScale = 1.06 - 0.14 * u;
      const scale = baseScale + arcBoost;

      // Nghiêng nhẹ vui mắt theo hướng bay rồi thẳng lại khi đáp giỏ
      const dir = item.endX >= item.startX ? 1 : -1;
      const tiltDeg = Math.sin(rawT * Math.PI) * 14 * dir;

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(
        3
      )}) rotate(${tiltDeg.toFixed(1)}deg)`;

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [item.startX, item.startY, item.endX, item.endY, midX, peakY]);

  return (
    <>
      {/* 3 chiếc lá xanh nhỏ bung nhẹ từ cành cây nơi quả táo vừa được hái */}
      <div
        style={{ left: item.startX + 28, top: item.startY + 24 }}
        className="fixed pointer-events-none"
        aria-hidden="true"
      >
        {[
          { lx: '-24px', delay: '0ms', color: '#22c55e' },
          { lx: '22px', delay: '60ms', color: '#4ade80' },
          { lx: '-6px', delay: '130ms', color: '#16a34a' },
        ].map((lf, idx) => (
          <svg
            key={idx}
            viewBox="0 0 20 14"
            width="16"
            height="11"
            className="animate-leaf-fall absolute -left-2 -top-1"
            style={
              {
                '--lx': lf.lx,
                animationDelay: lf.delay,
              } as React.CSSProperties
            }
          >
            <path
              d="M2 8 C6 1, 15 1, 19 6 C14 13, 6 13, 2 8 Z"
              fill={lf.color}
              stroke="#15803d"
              strokeWidth="1.2"
            />
          </svg>
        ))}
      </div>

      {/* Vệt bụi sao vàng lấp lánh dọc quỹ đạo bay */}
      {trailPoints.map((pt, idx) => (
        <svg
          key={idx}
          viewBox="0 0 24 24"
          width={pt.size}
          height={pt.size}
          style={{
            left: pt.x,
            top: pt.y,
            animationDelay: pt.delay,
            opacity: 0,
          }}
          className="animate-trail-sparkle fixed pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
            fill="#fef08a"
            stroke="#f59e0b"
            strokeWidth="1.2"
          />
        </svg>
      ))}

      {/* Quả táo bay theo đường cong Bezier 60fps GPU-accelerated */}
      <div
        ref={elRef}
        style={{
          transform: `translate3d(${item.startX}px, ${item.startY}px, 0)`,
          willChange: 'transform',
        }}
        className="fixed top-0 left-0 w-[56px] h-[56px]"
      >
        <AppleSvg
          letter={item.letter}
          letterStyle={letterStyle}
          isPressedGlow
          sizeClass="w-[56px] h-[56px]"
        />
      </div>
    </>
  );
};
