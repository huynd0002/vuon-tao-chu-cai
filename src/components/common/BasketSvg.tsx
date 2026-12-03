import React, { useEffect, useRef, useState } from 'react';
import { AppleSvg, LetterVectorGlyph } from './AppleSvg';
import { AppleItem, LetterStyle, TeamState } from '../../types/game';
import { MAX_SCORE_PER_TEAM } from '../../core/constants';
import { getAssetUrl } from '../../core/assetUrl';

interface BasketSvgProps {
  team: TeamState;
  harvestedApples?: AppleItem[];
  letterStyle?: LetterStyle;
  isHighlighted?: boolean;
  isPulseScore?: boolean;
  reduceMotion?: boolean;
  onBasketClick?: () => void;
  basketRef?: React.Ref<HTMLDivElement>;
  compact?: boolean;
}

/**
 * 10 vị trí sắp xếp quả táo nằm gọn trong lòng giỏ 3/4 (dùng % nên tự động co giãn chuẩn trên mọi cỡ iPad/TV)
 */
export const BASKET_INTERIOR_SLOTS: { xPercent: number; yPercent: number; zIndex: number }[] = [
  // Hàng 1 (5 quả phía trên lòng giỏ: 1 -> 5)
  { xPercent: 25, yPercent: 28, zIndex: 10 },
  { xPercent: 37.5, yPercent: 25, zIndex: 10 },
  { xPercent: 50, yPercent: 24, zIndex: 10 },
  { xPercent: 62.5, yPercent: 25, zIndex: 10 },
  { xPercent: 75, yPercent: 28, zIndex: 10 },
  // Hàng 2 (5 quả phía dưới nhưng vẫn nằm gọn bên trên vành trước của giỏ: 6 -> 10)
  { xPercent: 28, yPercent: 43, zIndex: 20 },
  { xPercent: 39, yPercent: 45, zIndex: 20 },
  { xPercent: 50, yPercent: 46, zIndex: 20 },
  { xPercent: 61, yPercent: 45, zIndex: 20 },
  { xPercent: 72, yPercent: 43, zIndex: 20 },
];

export const BasketSvg: React.FC<BasketSvgProps> = ({
  team,
  harvestedApples,
  letterStyle = 'serif-i',
  isHighlighted = false,
  isPulseScore = false,
  reduceMotion = false,
  onBasketClick,
  basketRef,
  compact = false,
}) => {
  const basketImgUrl = getAssetUrl('wicker-basket.png');

  const count = Math.min(
    harvestedApples ? harvestedApples.length : team.score,
    MAX_SCORE_PER_TEAM
  );

  // Hiệu ứng giỏ nhún đàn hồi nhẹ nhàng mỗi khi đón quả táo (đã xóa bỏ hoàn toàn chữ +1 và ngôi sao)
  const prevCountRef = useRef<number>(count);
  const [catchId, setCatchId] = useState<number>(0);

  useEffect(() => {
    if (count > prevCountRef.current) {
      setCatchId((prev) => prev + 1);
    }
    prevCountRef.current = count;
  }, [count]);

  useEffect(() => {
    if (isPulseScore) {
      setCatchId((prev) => prev + 1);
    }
  }, [isPulseScore]);

  const [isCatching, setIsCatching] = useState(false);
  useEffect(() => {
    if (catchId === 0 || reduceMotion) return;
    setIsCatching(true);
    const t = setTimeout(() => setIsCatching(false), 520);
    return () => clearTimeout(t);
  }, [catchId, reduceMotion]);

  const displayApples: { id: string; letter: TeamState['targetLetter'] }[] =
    harvestedApples && harvestedApples.length > 0
      ? harvestedApples
          .slice(0, MAX_SCORE_PER_TEAM)
          .map((a) => ({ id: a.id, letter: a.letter }))
      : Array.from({ length: count }, (_, idx) => ({
          id: `slot_${idx}`,
          letter: team.targetLetter,
        }));

  return (
    <div
      ref={basketRef}
      onClick={onBasketClick}
      className={`relative flex flex-col items-center select-none transition-all duration-150 ${
        onBasketClick ? 'cursor-pointer' : ''
      } ${isHighlighted ? 'scale-105' : ''}`}
    >
      {/* Viền phát sáng rực rỡ khi trẻ đang kéo táo đến gần rổ */}
      {isHighlighted && (
        <div
          className="absolute -inset-2.5 rounded-3xl border-4 border-yellow-300 bg-amber-300/35 shadow-[0_0_24px_#fde047] animate-pulse pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* Huy hiệu hoàn thành 10/10 */}
      {team.completed && (
        <div className="absolute -top-3.5 z-30 px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] md:text-xs font-black shadow-lg border-2 border-white flex items-center gap-1">
          <span>★ ĐỦ 10/10 QUẢ ★</span>
        </div>
      )}

      {/* Hình rổ mây 3/4 tự động co giãn + hiệu ứng nhún đàn hồi (squash & stretch) khi đón táo */}
      <div
        key={`squash_${isCatching ? catchId : 'idle'}`}
        style={{
          width: compact
            ? 'clamp(170px, min(27vw, 31dvh), 310px)'
            : 'clamp(195px, min(31vw, 34dvh), 390px)',
        }}
        className={`relative ${isCatching && !reduceMotion ? 'animate-basket-catch' : ''}`}
      >
        <div className="relative w-full aspect-[3/2]">
          <img
            src={basketImgUrl}
            alt={`Rổ chữ ${team.targetLetter}`}
            draggable={false}
            decoding="async"
            className="w-full h-full object-contain drop-shadow-xl pointer-events-none select-none"
          />

          {/* Các quả táo đã thu hoạch được xếp gọn gàng theo tỷ lệ % của rổ */}
          <div className="absolute inset-0 pointer-events-none">
            {displayApples.map((apple, idx) => {
              const pos = BASKET_INTERIOR_SLOTS[idx] || BASKET_INTERIOR_SLOTS[0];
              return (
                <div
                  key={apple.id}
                  style={{
                    left: `${pos.xPercent}%`,
                    top: `${pos.yPercent}%`,
                    zIndex: pos.zIndex,
                    width: '13.5%',
                    aspectRatio: '1 / 1',
                    transform: 'translate(-50%, -50%)',
                  }}
                  className="absolute transition-all duration-200 animate-bounce-pop"
                >
                  <AppleSvg
                    letter={apple.letter}
                    letterStyle={letterStyle}
                    sizeClass="w-full h-full"
                  />
                </div>
              );
            })}
          </div>

          {/* Chỉ hiển thị Chữ cái và Số lượng (ví dụ 7/10), đặt gọn lệch sang bên phải của giỏ */}
          <div
            className={`absolute -bottom-1 right-0.5 md:right-1.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-2xl border-3 shadow-xl ${team.bgLightClass} ${team.borderClass}`}
          >
            {/* Ô chữ cái mục tiêu (i, t, c) */}
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-xl bg-white border-2 border-amber-300 shadow-inner">
              <svg viewBox="22 20 56 58" className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7">
                <LetterVectorGlyph
                  letter={team.targetLetter}
                  letterStyle={letterStyle}
                />
              </svg>
            </span>

            {/* Số lượng X/10 */}
            <div
              className={`px-2.5 py-0.5 rounded-xl text-white font-black text-base sm:text-lg md:text-xl shadow-inner transition-transform ${
                team.badgeBgClass
              } ${isCatching || isPulseScore ? 'animate-bounce-pop' : ''}`}
            >
              {count}/{MAX_SCORE_PER_TEAM}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
