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
 * Vẽ bộ chữ cái thường mầm non "i, t, c" kiểu 3D bóng tròn y hệt hình mẫu cô gửi,
 * kích thước gọn gàng nằm lọt hoàn toàn bên trong lòng quả táo:
 * - Chữ 'i': Màu hồng đậm / đỏ hồng (#f43f5e -> #9f1239), thân tròn mập + dấu chấm tròn to có vệt sáng trắng.
 * - Chữ 't': Màu vàng cam tươi (#facc15 -> #b45309), thân đứng có móc cong nhẹ ở đáy và nét gạch ngang tròn trịa.
 * - Chữ 'c': Màu tím tươi (#9333ea -> #581c87), nét cong tròn dày mập có viền khối 3D và vệt sáng trắng.
 */
export const LetterVectorGlyph: React.FC<{
  letter: LetterTarget;
  letterStyle?: LetterStyle;
  color?: string;
}> = ({ letter }) => {
  const norm = String(letter || 'i').toLowerCase();

  if (norm === 'i') {
    return (
      <g>
        {/* Bóng đổ khối 3D dưới chữ i */}
        <rect x="44.5" y="47" width="12.5" height="23" rx="6.2" fill="#9f1239" />
        <circle cx="50.8" cy="36.5" r="6.3" fill="#9f1239" />

        {/* Thân chính chữ i màu hồng đỏ tươi */}
        <rect
          x="43.5"
          y="45.5"
          width="12.5"
          height="22.5"
          rx="6.2"
          fill="#f43f5e"
          stroke="#ffffff"
          strokeWidth="1.8"
        />
        {/* Dấu chấm tròn to của chữ i */}
        <circle
          cx="49.8"
          cy="35"
          r="6.3"
          fill="#f43f5e"
          stroke="#ffffff"
          strokeWidth="1.8"
        />

        {/* Vệt sáng bóng 3D màu trắng trên dấu chấm và thân chữ i */}
        <ellipse
          cx="47.8"
          cy="32.8"
          rx="2.2"
          ry="1.3"
          transform="rotate(-25 47.8 32.8)"
          fill="#ffffff"
          opacity="0.92"
        />
        <rect
          x="46.2"
          y="49"
          width="2.8"
          height="11"
          rx="1.4"
          fill="#fda4af"
          opacity="0.88"
        />
      </g>
    );
  }

  if (norm === 't') {
    return (
      <g>
        {/* Bóng khối 3D màu cam đậm phía dưới chữ t */}
        <path
          d="M50 34 L50 61 C50 65.5, 54.5 65.5, 57 64.5"
          fill="none"
          stroke="#b45309"
          strokeWidth="11.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="40.5"
          y1="45.5"
          x2="59.5"
          y2="45.5"
          stroke="#b45309"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Viền trắng nổi khối */}
        <path
          d="M49 32.5 L49 59.5 C49 64, 53.5 64, 56 63"
          fill="none"
          stroke="#ffffff"
          strokeWidth="13"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="39.5"
          y1="44"
          x2="58.5"
          y2="44"
          stroke="#ffffff"
          strokeWidth="11.5"
          strokeLinecap="round"
        />

        {/* Lớp màu vàng tươi chính của chữ t */}
        <path
          d="M49 32.5 L49 59.5 C49 64, 53.5 64, 56 63"
          fill="none"
          stroke="#facc15"
          strokeWidth="9.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="39.5"
          y1="44"
          x2="58.5"
          y2="44"
          stroke="#facc15"
          strokeWidth="8.5"
          strokeLinecap="round"
        />

        {/* Vệt sáng bóng 3D trên đỉnh chữ t */}
        <line
          x1="47"
          y1="32"
          x2="47"
          y2="39"
          stroke="#fef9c3"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // Chữ 'c' thường màu tím tươi 3D bóng tròn nằm gọn trong lòng quả táo
  return (
    <g>
      {/* Bóng đổ khối 3D màu tím đậm */}
      <path
        d="M58.5 42.5 C51 35, 38 40, 38 51.5 C38 63, 51 68, 58.5 60.5"
        fill="none"
        stroke="#581c87"
        strokeWidth="12"
        strokeLinecap="round"
      />
      {/* Viền trắng nổi bật */}
      <path
        d="M57.5 41 C50 33.5, 37 38.5, 37 50 C37 61.5, 50 66.5, 57.5 59"
        fill="none"
        stroke="#ffffff"
        strokeWidth="13.5"
        strokeLinecap="round"
      />
      {/* Thân chính chữ c màu tím tươi */}
      <path
        d="M57.5 41 C50 33.5, 37 38.5, 37 50 C37 61.5, 50 66.5, 57.5 59"
        fill="none"
        stroke="#9333ea"
        strokeWidth="10.2"
        strokeLinecap="round"
      />
      {/* Vệt sáng bóng 3D màu tím nhạt / trắng trên vòng cung chữ c */}
      <path
        d="M53 38.5 C46.5 36, 40 40.5, 39 47"
        fill="none"
        stroke="#f3e8ff"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </g>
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
      } ${isSending ? 'opacity-80 scale-95' : ''} ${isWrongShake ? 'animate-bounce' : ''}`}
      style={{
        filter: activeGlow
          ? 'drop-shadow(0 0 12px rgba(251, 191, 36, 0.95)) drop-shadow(0 0 22px rgba(254, 240, 138, 0.9))'
          : 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.28))',
      }}
    >
      {/* VFX hào quang phát sáng rực rỡ khi trái táo được đè/chạm hoặc đang kéo vào giỏ */}
      {activeGlow && (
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

      {/* Chữ cái i / t / c 3D nằm lọt gọn gàng ngay chính giữa lòng quả táo */}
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
