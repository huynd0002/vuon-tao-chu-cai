import React from 'react';
import { LetterStyle, LetterTarget } from '../../types/game';
import { getAssetUrl } from '../../core/assetUrl';

interface AppleSvgProps {
  letter: LetterTarget;
  letterStyle?: LetterStyle;
  isSelected?: boolean;
  isDragging?: boolean;
  isPressedGlow?: boolean;
  isSending?: boolean;
  isWrongShake?: boolean;
  sizeClass?: string;
}

/**
 * Hiển thị đúng 100% bộ chữ cái mẫu "i, t, c" do giáo viên cung cấp
 * (3 màu nổi bật: i đỏ hồng, t xanh dương đậm, c tím đậm).
 */
export const LetterVectorGlyph: React.FC<{
  letter: LetterTarget;
  letterStyle?: LetterStyle;
  color?: string;
}> = ({ letter }) => {
  const raw = String(letter || 'i').trim().toLowerCase();
  const norm: LetterTarget = raw === 't' ? 't' : raw === 'c' ? 'c' : 'i';
  const letterUrl = getAssetUrl(`letter-${norm}.png`);

  return (
    <image
      href={letterUrl}
      x="20"
      y="20"
      width="60"
      height="60"
      preserveAspectRatio="xMidYMid meet"
    />
  );
};

export const AppleSvg: React.FC<AppleSvgProps> = ({
  letter,
  letterStyle = 'serif-i',
  isSelected = false,
  isDragging = false,
  isPressedGlow = false,
  isSending = false,
  isWrongShake = false,
  sizeClass = 'w-16 h-16',
}) => {
  const appleSpriteUrl = getAssetUrl('apple-fruit.png');
  const activeGlow = isDragging || isSelected || isPressedGlow;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${
        isDragging
          ? 'scale-125 z-50'
          : activeGlow
          ? 'scale-115 z-30 transition-transform duration-150'
          : 'transition-transform duration-150 hover:scale-105'
      } ${isSending ? 'opacity-80 scale-95' : ''} ${
        isWrongShake ? 'animate-wrong-shake z-40' : ''
      }`}
      style={{
        filter: isWrongShake
          ? 'drop-shadow(0 0 12px rgba(244, 63, 94, 0.9))'
          : activeGlow
          ? 'drop-shadow(0 0 12px rgba(251, 191, 36, 0.95)) drop-shadow(0 0 22px rgba(254, 240, 138, 0.9))'
          : 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.28))',
      }}
    >
      {/* Viền đỏ dịu nhắc nhẹ khi kéo nhầm chữ */}
      {isWrongShake && (
        <span
          className="absolute -inset-1.5 rounded-full border-3 border-rose-400 bg-rose-400/20 pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* VFX hào quang phát sáng rực rỡ khi trái táo được đè/chạm hoặc đang kéo vào giỏ */}
      {activeGlow && !isWrongShake && (
        <>
          <span
            className="absolute -inset-2 rounded-full bg-amber-300/45 blur-[4px] animate-pulse pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute -inset-1 rounded-full border-3 border-yellow-200 shadow-[0_0_14px_#fde047] pointer-events-none"
            aria-hidden="true"
          />
        </>
      )}

      {/* Sprite hình quả táo rời căng mọng */}
      <img
        src={appleSpriteUrl}
        alt={`Quả táo chữ ${letter}`}
        draggable={false}
        className="w-full h-full object-contain pointer-events-none select-none"
      />

      {/* Chữ cái mẫu i / t / c nằm lọt gọn gàng ngay chính giữa lòng quả táo */}
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
      >
        <g transform="translate(50, 56) scale(0.84) translate(-50, -50)">
          <LetterVectorGlyph letter={letter} letterStyle={letterStyle} />
        </g>
      </svg>
    </div>
  );
};
