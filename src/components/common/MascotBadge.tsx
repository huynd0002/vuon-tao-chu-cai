import React from 'react';
import { MascotId } from '../../types/game';
import { getAssetUrl } from '../../core/assetUrl';

interface MascotBadgeProps {
  mascot: MascotId | string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9 p-0.5',
  md: 'w-12 h-12 p-1',
  lg: 'w-16 h-16 p-1',
  xl: 'w-20 h-20 p-1.5',
};

export const MascotBadge: React.FC<MascotBadgeProps> = ({
  mascot,
  size = 'md',
  className = '',
}) => {
  const sizeCls = SIZE_MAP[size];

  // Tương thích ngược nếu có room cũ mang tên mascot cũ
  const normalized: MascotId =
    mascot === 'lotus' || mascot === 'rabbit'
      ? 'lotus'
      : mascot === 'rose' || mascot === 'bear'
      ? 'rose'
      : 'daisy';

  if (normalized === 'lotus') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-full bg-pink-50 border-2 border-pink-400 shadow-sm overflow-hidden ${sizeCls} ${className}`}
        aria-label="Biểu tượng Đội Hoa Sen"
      >
        <img
          src={getAssetUrl('flower-sen.png')}
          alt="Hoa Sen"
          draggable={false}
          className="w-full h-full object-contain select-none pointer-events-none"
        />
      </div>
    );
  }

  if (normalized === 'rose') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-full bg-rose-50 border-2 border-rose-400 shadow-sm overflow-hidden ${sizeCls} ${className}`}
        aria-label="Biểu tượng Đội Hoa Hồng"
      >
        <img
          src={getAssetUrl('flower-hong.png')}
          alt="Hoa Hồng"
          draggable={false}
          className="w-full h-full object-contain select-none pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full bg-amber-50 border-2 border-amber-400 shadow-sm overflow-hidden ${sizeCls} ${className}`}
      aria-label="Biểu tượng Đội Hoa Cúc"
    >
      <img
        src={getAssetUrl('flower-cuc.png')}
        alt="Hoa Cúc"
        draggable={false}
        className="w-full h-full object-contain select-none pointer-events-none"
      />
    </div>
  );
};
