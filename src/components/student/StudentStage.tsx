import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  VolumeX,
  WifiOff,
  RotateCcw,
  Music,
  Sparkles,
  Settings,
  X,
} from 'lucide-react';
import {
  AppleItem,
  HarvestAppleResult,
  RoomState,
  TeamId,
  TreeIndex,
} from '../../types/game';
import { TreeSvg } from '../common/TreeSvg';
import { BasketSvg } from '../common/BasketSvg';
import { AppleSvg, LetterVectorGlyph } from '../common/AppleSvg';
import { MascotBadge } from '../common/MascotBadge';
import { OrchardAmbientVfx } from '../common/OrchardAmbientVfx';
import { soundService } from '../../services/audio';
import { ConnectionState } from '../../services/sync/types';
import { getAssetUrl } from '../../core/assetUrl';
import { normalizeLetterTarget } from '../../core/gameEngine';

interface DragGhostState {
  apple: AppleItem;
  pointerId: number;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  moved: boolean;
}

interface StudentStageProps {
  room: RoomState;
  teamId: TeamId;
  connectionState: ConnectionState;
  onHarvestApple: (appleId: string, requestId: string) => Promise<HarvestAppleResult>;
}

export const StudentStage: React.FC<StudentStageProps> = ({
  room,
  teamId,
  connectionState,
  onHarvestApple,
}) => {
  const team = room.teams[teamId];
  const orchardBgUrl = getAssetUrl('orchard-bg.jpg');

  const [selectedAppleId, setSelectedAppleId] = useState<string | null>(null);
  const [dragGhost, setDragGhost] = useState<DragGhostState | null>(null);
  const [basketNear, setBasketNear] = useState(false);
  const [wrongAppleId, setWrongAppleId] = useState<string | null>(null);
  const [targetPulseHint, setTargetPulseHint] = useState(false);
  const [scorePulse, setScorePulse] = useState(false);
  const [hintBanner, setHintBanner] = useState<string | null>(null);
  const [muted, setMuted] = useState(soundService.isMuted());
  const [bgMusic, setBgMusic] = useState(soundService.isBgMusicEnabled());
  const [countdownNum, setCountdownNum] = useState<number | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [celebratingGlow, setCelebratingGlow] = useState(false);
  const [shaking5s, setShaking5s] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [optimisticApples, setOptimisticApples] = useState<AppleItem[]>([]);

  const activePointerIdRef = useRef<number | null>(null);
  const basketRef = useRef<HTMLDivElement | null>(null);
  const completedCelebratedRef = useRef<boolean>(false);
  const currentRoundRef = useRef<string>(room.roundId);

  useEffect(() => {
    soundService.setRole('student-ipad');
    return () => {
      soundService.stopBgMusic(true);
    };
  }, []);

  // Đồng bộ nhạc nền trên iPad: chỉ lên từ từ (fade-in 3s) khi bắt đầu đếm ngược 3-2-1 và phát trong lúc chơi
  const prevStatusForMusicRef = useRef<string>(room.status);
  useEffect(() => {
    const prev = prevStatusForMusicRef.current;
    prevStatusForMusicRef.current = room.status;

    if (room.status === 'countdown') {
      soundService.fadeInBgMusic(3000, true);
    } else if (room.status === 'playing') {
      if (prev !== 'countdown') {
        soundService.fadeInBgMusic(900, false);
      }
    } else if (room.status === 'waiting' || room.status === 'staging') {
      soundService.stopBgMusic(true);
    } else if (room.status === 'paused' || room.status === 'paused_by_disconnect') {
      soundService.stopBgMusic(false);
    }
  }, [room.status]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth && window.innerWidth < 820);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Reset khi sang lượt chơi mới
  useEffect(() => {
    if (room.roundId !== currentRoundRef.current) {
      currentRoundRef.current = room.roundId;
      completedCelebratedRef.current = false;
      setSelectedAppleId(null);
      setDragGhost(null);
      setOptimisticApples([]);
      setWrongAppleId(null);
      setHintBanner(null);
      setCelebratingGlow(false);
      setShaking5s(false);
      setMenuOpen(false);
      activePointerIdRef.current = null;
    }
  }, [room.roundId]);

  // Dọn các quả optimistic đã được server chính thức xác nhận trong room.apples
  useEffect(() => {
    setOptimisticApples((prev) =>
      prev.filter((opt) => {
        const serverApple = room.apples.find((a) => a.id === opt.id);
        return serverApple && serverApple.harvestedBy === null;
      })
    );
  }, [room.apples]);

  // Yêu cầu 5: Chỉ đếm 3 . 2 . 1 không hiển thị chữ gì hết
  useEffect(() => {
    if (room.status !== 'countdown' || !room.countdownEndsAt) {
      setCountdownNum(null);
      return;
    }
    const tick = () => {
      const remain = (room.countdownEndsAt || 0) - Date.now();
      if (remain <= 0) {
        setCountdownNum(null);
        return;
      }
      setCountdownNum(Math.min(3, Math.max(1, Math.ceil(remain / 1000))));
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [room.status, room.countdownEndsAt]);

  // Yêu cầu 4 & 7: Khi hoàn thành ở máy bé -> pháo hoa, hoa giấy, sáng nhẹ, và hiệu ứng rung CHỈ DIỄN RA TRONG ĐÚNG 5 GIÂY
  useEffect(() => {
    if (!team.completed) {
      setCelebratingGlow(false);
      setShaking5s(false);
      return;
    }

    setCelebratingGlow(true);
    if (completedCelebratedRef.current) return;
    completedCelebratedRef.current = true;

    setShaking5s(true);
    const stopShakeTimer = setTimeout(() => {
      setShaking5s(false);
    }, 5000);

    soundService.playTeamCompleted();

    if (room.options.reduceMotion) {
      return () => clearTimeout(stopShakeTimer);
    }

    const fireBurst = (originX: number, originY: number, count: number) => {
      confetti({
        particleCount: count,
        spread: 75,
        startVelocity: 38,
        origin: { x: originX, y: originY },
        colors: ['#f43f5e', '#facc15', '#a855f7', '#22c55e', '#38bdf8'],
      });
    };

    fireBurst(0.5, 0.65, 55);
    const t1 = setTimeout(() => fireBurst(0.2, 0.6, 40), 400);
    const t2 = setTimeout(() => fireBurst(0.8, 0.6, 40), 800);
    const t3 = setTimeout(() => fireBurst(0.5, 0.5, 65), 1400);

    return () => {
      clearTimeout(stopShakeTimer);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [team.completed, room.options.reduceMotion]);

  // Danh sách các quả táo đã nằm trong rổ của đội
  const teamHarvestedApples = useMemo(() => {
    const confirmed = room.apples
      .filter((a) => a.harvestedBy === teamId)
      .sort((a, b) => (a.harvestSequence || 0) - (b.harvestSequence || 0));

    const confirmedIds = new Set(confirmed.map((a) => a.id));
    const pending = optimisticApples.filter((a) => !confirmedIds.has(a.id));
    return [...confirmed, ...pending];
  }, [room.apples, teamId, optimisticApples]);

  const hiddenAppleIds = useMemo(
    () => new Set(optimisticApples.map((a) => a.id)),
    [optimisticApples]
  );

  const canInteract =
    room.status === 'playing' &&
    connectionState === 'connected' &&
    !team.completed &&
    teamHarvestedApples.length < 10;

  const isPointNearBasket = (clientX: number, clientY: number): boolean => {
    const el = basketRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const padding = 65;
    return (
      clientX >= rect.left - padding &&
      clientX <= rect.right + padding &&
      clientY >= rect.top - padding &&
      clientY <= rect.bottom + padding
    );
  };

  const submitHarvestAttempt = async (apple: AppleItem) => {
    if (!canInteract) return;
    setSelectedAppleId(null);

    const normalizedAppleLetter = normalizeLetterTarget(apple.letter);
    const normalizedTeamTarget = normalizeLetterTarget(team.targetLetter);

    if (normalizedAppleLetter !== normalizedTeamTarget) {
      soundService.playHarvestWrong();
      setWrongAppleId(apple.id);
      setTargetPulseHint(true);
      if (room.options.hintEnabled) {
        setHintBanner(
          `Quả đó là chữ "${normalizedAppleLetter}". ${team.name} hãy tìm quả có chữ "${normalizedTeamTarget}" nhé!`
        );
      }
      setTimeout(() => {
        setWrongAppleId(null);
        setTargetPulseHint(false);
      }, 1100);
      return;
    }

    const reqId = `req_${room.roundId}_${teamId}_${apple.id}_${Date.now()}`;
    setOptimisticApples((prev) => [...prev, { ...apple, letter: normalizedAppleLetter }]);
    soundService.playHarvestCorrect();
    setScorePulse(true);
    setHintBanner(null);
    setTimeout(() => setScorePulse(false), 360);

    try {
      const result = await onHarvestApple(apple.id, reqId);
      if (!result.ok) {
        setOptimisticApples((prev) => prev.filter((a) => a.id !== apple.id));
      }
    } catch {
      setOptimisticApples((prev) => prev.filter((a) => a.id !== apple.id));
    }
  };

  const handleApplePointerDown = (
    apple: AppleItem,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (!canInteract) return;

    if (
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== e.pointerId
    ) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    soundService.unlockAudio(false);
    soundService.playPickApple();

    activePointerIdRef.current = e.pointerId;
    setSelectedAppleId(apple.id);
    setDragGhost({
      apple,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      moved: false,
    });
    setBasketNear(isPointNearBasket(e.clientX, e.clientY));
  };

  useEffect(() => {
    if (!dragGhost) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current) return;
      e.preventDefault();
      const dist = Math.hypot(e.clientX - dragGhost.startX, e.clientY - dragGhost.startY);
      const moved = dragGhost.moved || dist > 6;
      setDragGhost((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              moved,
            }
          : null
      );
      setBasketNear(isPointNearBasket(e.clientX, e.clientY));
    };

    const handlePointerUpOrCancel = (e: PointerEvent) => {
      if (e.pointerId !== activePointerIdRef.current) return;
      const droppedInBasket = isPointNearBasket(e.clientX, e.clientY);
      const apple = dragGhost.apple;

      activePointerIdRef.current = null;
      setDragGhost(null);
      setBasketNear(false);

      if (droppedInBasket) {
        submitHarvestAttempt(apple);
      } else {
        setSelectedAppleId(apple.id);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUpOrCancel);
    window.addEventListener('pointercancel', handlePointerUpOrCancel);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUpOrCancel);
      window.removeEventListener('pointercancel', handlePointerUpOrCancel);
    };
  }, [dragGhost, canInteract]);

  const handleBasketTap = () => {
    if (!canInteract || !selectedAppleId) return;
    const apple = room.apples.find(
      (a) => a.id === selectedAppleId && a.harvestedBy === null
    );
    if (apple) {
      submitHarvestAttempt(apple);
    }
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

  const selectedAppleObj = selectedAppleId
    ? room.apples.find((a) => a.id === selectedAppleId && a.harvestedBy === null)
    : null;

  // Yêu cầu 3: Kiểm tra tình trạng kết nối của Máy Cô truyền vào Máy Học Sinh
  const isTeacherOnline =
    connectionState === 'connected' && room.status !== 'paused_by_disconnect';

  return (
    <div
      style={{
        backgroundImage: `url("${orchardBgUrl}")`,
        backgroundSize: 'cover',
        backgroundPosition: 'center bottom',
      }}
      className={`play-zone-lock relative h-[100dvh] max-h-[100dvh] w-full overflow-hidden flex flex-col justify-between bg-sky-200 select-none ${
        shaking5s && !room.options.reduceMotion ? 'animate-celebrate-shake' : ''
      }`}
    >
      {/* Cảnh nền vườn sinh động nhẹ (tia nắng, mây trôi, bướm bay) */}
      <OrchardAmbientVfx reduceMotion={room.options.reduceMotion} />

      {/* Lớp ánh sáng lung linh chúc mừng khi đội bé hoàn thành 10/10 */}
      {celebratingGlow && (
        <div
          className="pointer-events-none fixed inset-0 z-30 border-8 border-yellow-300/80 shadow-[inset_0_0_80px_rgba(250,204,21,0.55)] animate-pulse"
          aria-hidden="true"
        />
      )}

      {/* Thanh tiêu đề lớn của Đội trên iPad + Hiệu ứng báo tình trạng kết nối Máy Cô + Nút Menu ở góc */}
      <header className="relative z-30 max-w-[1600px] w-full mx-auto px-3 pt-2 flex flex-wrap items-center justify-between gap-2">
        <div
          className={`flex items-center gap-3 px-4 py-1.5 rounded-3xl border-4 shadow-lg bg-white/95 transition-transform ${
            team.borderClass
          } ${targetPulseHint ? 'scale-105 ring-4 ring-amber-400' : ''}`}
        >
          <MascotBadge mascot={team.mascot} size="md" />
          <div className="flex items-center gap-2">
            <span className={`text-lg md:text-2xl font-black ${team.textClass}`}>
              {team.name.toUpperCase()} • TÌM CHỮ
            </span>
            <span
              className={`w-11 h-11 md:w-12 md:h-12 rounded-2xl bg-amber-50 border-3 border-amber-400 inline-flex items-center justify-center shadow-inner ${
                targetPulseHint ? 'animate-bounce' : ''
              }`}
            >
              <svg viewBox="22 20 56 58" className="w-8 h-8">
                <LetterVectorGlyph
                  letter={team.targetLetter}
                  letterStyle={room.options.letterStyle}
                />
              </svg>
            </span>
          </div>
        </div>

        {/* Góc phải: Hiệu ứng báo tình trạng kết nối Máy Cô - Máy Học Sinh & Nút Menu tùy chọn ở góc */}
        <div className="flex items-center gap-2">
          {isPortrait && (
            <span className="px-2.5 py-1 rounded-xl bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xoay ngang</span>
            </span>
          )}

          {/* Yêu cầu 3: Hiệu ứng báo hiệu tình trạng kết nối giữa Máy Cô và Máy Học Sinh */}
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border-2 text-xs md:text-sm font-black shadow-sm ${
              isTeacherOnline
                ? 'bg-emerald-50/95 border-emerald-400 text-emerald-900'
                : 'bg-amber-100/95 border-amber-400 text-amber-900 animate-pulse'
            }`}
          >
            <span className="relative flex h-3 w-3">
              {isTeacherOnline && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
              )}
              <span
                className={`relative inline-flex rounded-full h-3 w-3 ${
                  isTeacherOnline ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            </span>
            <span>
              {isTeacherOnline ? 'Đã nối Máy Cô ↔ Máy Bé' : 'Đang chờ tín hiệu Máy Cô...'}
            </span>
          </div>

          {/* Yêu cầu 5: Đưa các tùy chọn âm thanh vào 1 Button Menu ở góc */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="min-h-[44px] px-3.5 py-1.5 rounded-2xl bg-white/95 hover:bg-white border-2 border-amber-300 text-slate-800 font-black text-xs md:text-sm flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              {menuOpen ? (
                <X className="w-5 h-5 text-rose-600" />
              ) : (
                <Settings className="w-5 h-5 text-emerald-700" />
              )}
              <span>Menu</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-white rounded-3xl shadow-2xl border-4 border-amber-300 p-3.5 z-50 space-y-2 animate-bounce-pop">
                <div className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
                  Tùy chọn âm thanh
                </div>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="w-full min-h-[42px] px-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center justify-between cursor-pointer"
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
                    {muted ? 'Tắt' : 'Bật'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleBgMusic}
                  className="w-full min-h-[42px] px-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-sky-600" />
                    <span>Nhạc nền</span>
                  </span>
                  <span className="text-xs font-black">
                    {bgMusic ? 'Bật' : 'Tắt'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Băng gợi ý nhẹ khi bé chọn nhầm chữ hoặc khi đang đè chọn 1 quả táo */}
      <div className="relative z-20 max-w-2xl w-full mx-auto px-4 min-h-[26px] flex items-center justify-center">
        {hintBanner ? (
          <div className="px-4 py-1 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-950 font-black text-sm md:text-base shadow-md animate-bounce-pop">
            💡 {hintBanner}
          </div>
        ) : selectedAppleObj ? (
          <div className="px-4 py-1 rounded-2xl bg-emerald-100 border-2 border-emerald-400 text-emerald-900 font-extrabold text-xs md:text-sm shadow-md">
            ✨ Quả táo chữ &ldquo;{selectedAppleObj.letter}&rdquo; đang sáng! Kéo hoặc chạm vào rổ ở dưới nhé!
          </div>
        ) : null}
      </div>

      {/* KHU VỰC 3 CÂY TÁO TO LỚN GẤP ĐÔI TRÊN NỀN VƯỜN (Các quả nằm rời rạc không che khuất nhau) */}
      <section className="relative z-10 max-w-[1640px] w-full mx-auto px-1 md:px-3 my-auto grid grid-cols-3 gap-1 md:gap-4 items-end">
        {([0, 1, 2] as TreeIndex[]).map((treeIdx) => {
          const treeApples = room.apples.filter((a) => a.treeIndex === treeIdx);
          return (
              <TreeSvg
                key={treeIdx}
                treeIndex={treeIdx}
                label={`Cây táo ${treeIdx + 1}`}
                apples={treeApples}
                letterStyle={room.options.letterStyle}
                selectedAppleId={selectedAppleId}
                draggingAppleId={dragGhost?.apple.id || null}
                wrongAppleId={wrongAppleId}
                hiddenAppleIds={hiddenAppleIds}
                reduceMotion={room.options.reduceMotion}
                interactive={canInteract}
                onApplePointerDown={handleApplePointerDown}
              />
            );
          })}
        </section>

        {/* KHU VỰC RỔ MÂY 3/4 RỖNG LÒNG CỦA ĐỘI MÌNH */}
        <section className="relative z-20 w-full pt-0.5 pb-2 px-4 flex flex-col items-center">
          <BasketSvg
            team={{
              ...team,
              score: Math.max(team.score, teamHarvestedApples.length),
            }}
            harvestedApples={teamHarvestedApples}
            letterStyle={room.options.letterStyle}
            isHighlighted={basketNear || Boolean(selectedAppleObj)}
            isPulseScore={scorePulse}
            reduceMotion={room.options.reduceMotion}
            onBasketClick={handleBasketTap}
            basketRef={basketRef}
          />
        </section>

      {/* QUẢ TÁO ĐANG ĐƯỢC KÉO THEO NGÓN TAY CỦA BÉ (KÈM SAO LẤP LÁNH BAO QUANH) */}
      {dragGhost && (
        <div
          style={{
            transform: `translate3d(${dragGhost.currentX - 44}px, ${
              dragGhost.currentY - 44
            }px, 0)`,
            willChange: 'transform',
          }}
          className="pointer-events-none fixed top-0 left-0 z-50 w-[88px] h-[88px]"
        >
          {!room.options.reduceMotion && (
            <>
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 absolute -top-2 -left-2 animate-ping opacity-80"
                aria-hidden="true"
              >
                <path
                  d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                  fill="#fde047"
                />
              </svg>
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 absolute -top-1 -right-2 animate-pulse"
                aria-hidden="true"
              >
                <path
                  d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                  fill="#fef08a"
                />
              </svg>
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 absolute -bottom-1 -left-1 animate-pulse"
                aria-hidden="true"
              >
                <path
                  d="M12 1 L14.8 9.2 L23 12 L14.8 14.8 L12 23 L9.2 14.8 L1 12 L9.2 9.2 Z"
                  fill="#fb923c"
                />
              </svg>
            </>
          )}
          <AppleSvg
            letter={dragGhost.apple.letter}
            letterStyle={room.options.letterStyle}
            isDragging
            isPressedGlow
            sizeClass="w-[88px] h-[88px]"
          />
        </div>
      )}

      {/* BĂNG BÁO MẤT MẠNG TẠM THỜI */}
      {connectionState !== 'connected' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center shadow-2xl border-4 border-amber-400">
            <WifiOff className="w-12 h-12 text-amber-600 mx-auto mb-2 animate-pulse" />
            <h2 className="text-2xl font-black text-slate-800 mb-1">
              Đang kết nối lại với Máy Cô...
            </h2>
            <p className="text-sm font-semibold text-slate-600">
              Bé chờ một chút nhé, máy đang nối lại với vườn táo của cô giáo.
            </p>
          </div>
        </div>
      )}

      {/* Khi vào trong sân chơi ở trạng thái 'staging', bé nhìn thấy vườn táo và chờ cô bấm BẮT ĐẦU */}
      {room.status === 'staging' && (
        <div className="fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white/95 rounded-3xl max-w-md w-full p-7 text-center shadow-2xl border-4 border-amber-400 animate-bounce-pop">
            <MascotBadge mascot={team.mascot} size="xl" className="mx-auto mb-3" />
            <h2 className={`text-2xl md:text-3xl font-black mb-2 ${team.textClass}`}>
              {team.name} Đã Sẵn Sàng!
            </h2>
            <p className="text-slate-700 font-bold text-base">
              Hãy nhìn sẵn các quả táo chữ{' '}
              <b className="text-rose-600 text-xl">&ldquo;{team.targetLetter}&rdquo;</b> trên cây nhé!
            </p>
            <div className="mt-4 py-2.5 px-4 rounded-2xl bg-amber-100 border-2 border-amber-300 text-amber-950 font-black text-sm animate-pulse">
              ⏳ Đang chờ cô giáo bấm BẮT ĐẦU...
            </div>
          </div>
        </div>
      )}

      {/* Yêu cầu 5: OVERLAY ĐẾM NGƯỢC CHỈ HIỂN THỊ SỐ 3 . 2 . 1 Ở CHÍNH GIỮA, KHÔNG HIỂN THỊ CHỮ GÌ HẾT */}
      {room.status === 'countdown' && countdownNum !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center">
          <div className="w-48 h-48 md:w-60 md:h-60 rounded-full bg-rose-600 border-8 border-amber-300 shadow-[0_0_70px_rgba(251,191,36,0.9)] flex items-center justify-center text-white text-8xl md:text-9xl font-black animate-bounce">
            {countdownNum}
          </div>
        </div>
      )}

      {/* OVERLAY TẠM DỪNG TỪ CÔ GIÁO */}
      {(room.status === 'paused' || room.status === 'paused_by_disconnect') && (
        <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center shadow-2xl border-4 border-amber-400">
            <MascotBadge mascot={team.mascot} size="xl" className="mx-auto mb-2" />
            <h2 className="text-2xl font-black text-slate-800 mb-1">
              Cô Giáo Đang Tạm Dừng
            </h2>
            <p className="text-slate-600 font-semibold">
              {team.name} đã hái được <b>{team.score}/10</b> quả táo. Bé chờ cô bấm tiếp tục nhé!
            </p>
          </div>
        </div>
      )}

      {/* Yêu cầu 4: POP-UP CHÚC MỪNG NẰM Ở CHÍNH GIỮA MÀN HÌNH */}
      {(team.completed || room.status === 'finished') && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            className={`rounded-3xl max-w-lg w-full p-7 text-center shadow-[0_0_60px_rgba(250,204,21,0.95)] border-4 animate-bounce-pop bg-white/95 ${team.borderClass}`}
          >
            <div className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-amber-100 border-2 border-amber-400 text-amber-900 font-black text-sm mb-3">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>★ CHÚC MỪNG ĐỘI HOÀN THÀNH 10/10 ★</span>
              <Sparkles className="w-4 h-4 text-amber-600" />
            </div>

            <MascotBadge mascot={team.mascot} size="xl" className="mx-auto my-2" />

            <h2 className={`text-3xl md:text-4xl font-black ${team.textClass}`}>
              Hoan Hô {team.name}!
            </h2>

            {team.completedRank && (
              <div className="mt-2">
                <span className="inline-block px-4 py-1 rounded-full bg-rose-600 text-white font-black text-sm shadow">
                  🏆 Về đích hạng {team.completedRank}
                </span>
              </div>
            )}

            <p className="text-slate-700 font-bold mt-3 mb-4 text-base">
              Các bé đã thu hoạch đủ <b>10/10</b> quả táo chữ{' '}
              <b>&ldquo;{team.targetLetter}&rdquo;</b> vào rổ!
            </p>

            <div
              className={`inline-block px-7 py-2 rounded-2xl text-white font-black text-2xl shadow-md ${team.badgeBgClass}`}
            >
              10/10 🍎
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
