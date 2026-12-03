import React from 'react';

interface OrchardAmbientVfxProps {
  reduceMotion?: boolean;
}

/**
 * Hiệu ứng cảnh nền vườn nhẹ nhàng (pointer-events-none, nằm dưới tầng cây/táo):
 * - Tia nắng ấm xoay chậm ở góc trên bầu trời
 * - 2 đám mây mềm trôi lững lờ
 * - 2 chú bướm nhỏ bay lượn nhẹ phía trên chân trời
 * Tự động ẩn khi chế độ "Giảm chuyển động" được bật.
 */
export const OrchardAmbientVfx: React.FC<OrchardAmbientVfxProps> = ({
  reduceMotion = false,
}) => {
  if (reduceMotion) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Tia nắng ấm xoay nhẹ phía trên bầu trời */}
      <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[420px] h-[420px] opacity-30">
        <svg viewBox="0 0 200 200" className="w-full h-full animate-sun-spin">
          <defs>
            <radialGradient id="sunGlowGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#fde047" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="95" fill="url(#sunGlowGrad)" />
          {Array.from({ length: 12 }).map((_, i) => (
            <polygon
              key={i}
              points="100,100 94,8 106,8"
              fill="#fef9c3"
              opacity="0.35"
              transform={`rotate(${i * 30} 100 100)`}
            />
          ))}
        </svg>
      </div>

      {/* 2 đám mây trắng mờ trôi chậm phía trên */}
      <div
        className="absolute top-6 left-0 opacity-55 animate-cloud-slow"
        style={{ animationDelay: '-18s' }}
      >
        <svg viewBox="0 0 180 70" className="w-36 md:w-48 h-auto">
          <path
            d="M32 58 H148 C162 58 170 48 166 36 C163 26 152 21 142 23 C136 10 120 4 105 10 C96 3 80 4 72 14 C60 12 47 20 45 32 C31 32 22 44 26 54 C28 57 30 58 32 58 Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      <div
        className="absolute top-14 left-0 opacity-45 animate-cloud-slower"
        style={{ animationDelay: '-46s' }}
      >
        <svg viewBox="0 0 180 70" className="w-28 md:w-36 h-auto">
          <path
            d="M32 58 H148 C162 58 170 48 166 36 C163 26 152 21 142 23 C136 10 120 4 105 10 C96 3 80 4 72 14 C60 12 47 20 45 32 C31 32 22 44 26 54 C28 57 30 58 32 58 Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      {/* Bướm nhỏ bay lượn nhẹ phía trên bầu trời (không che quả hay chữ) */}
      <div className="absolute top-0 left-0 animate-butterfly-a opacity-85">
        <svg viewBox="0 0 40 32" className="w-7 h-6 md:w-9 md:h-7 drop-shadow-xs">
          <g className="animate-wing-flap">
            <ellipse cx="13" cy="12" rx="9" ry="7" fill="#fbbf24" stroke="#d97706" strokeWidth="1.2" />
            <ellipse cx="27" cy="12" rx="9" ry="7" fill="#fbbf24" stroke="#d97706" strokeWidth="1.2" />
            <ellipse cx="14" cy="21" rx="6" ry="5" fill="#fde68a" stroke="#d97706" strokeWidth="1" />
            <ellipse cx="26" cy="21" rx="6" ry="5" fill="#fde68a" stroke="#d97706" strokeWidth="1" />
          </g>
          <rect x="18.6" y="9" width="2.8" height="15" rx="1.4" fill="#78350f" />
        </svg>
      </div>

      <div
        className="absolute top-0 left-0 animate-butterfly-b opacity-80"
        style={{ animationDelay: '-11s' }}
      >
        <svg viewBox="0 0 40 32" className="w-6 h-5 md:w-8 md:h-6 drop-shadow-xs">
          <g className="animate-wing-flap">
            <ellipse cx="13" cy="12" rx="9" ry="7" fill="#f472b6" stroke="#be185d" strokeWidth="1.2" />
            <ellipse cx="27" cy="12" rx="9" ry="7" fill="#f472b6" stroke="#be185d" strokeWidth="1.2" />
            <ellipse cx="14" cy="21" rx="6" ry="5" fill="#fbcfe8" stroke="#be185d" strokeWidth="1" />
            <ellipse cx="26" cy="21" rx="6" ry="5" fill="#fbcfe8" stroke="#be185d" strokeWidth="1" />
          </g>
          <rect x="18.6" y="9" width="2.8" height="15" rx="1.4" fill="#831843" />
        </svg>
      </div>
    </div>
  );
};
