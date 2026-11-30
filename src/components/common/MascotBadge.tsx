import React from 'react';

interface MascotBadgeProps {
  mascot: 'rabbit' | 'bear' | 'cat';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20',
};

export const MascotBadge: React.FC<MascotBadgeProps> = ({
  mascot,
  size = 'md',
  className = '',
}) => {
  const sizeCls = SIZE_MAP[size];

  if (mascot === 'rabbit') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-full bg-rose-100 border-2 border-rose-400 shadow-sm ${sizeCls} ${className}`}
        aria-label="Linh vật Đội Thỏ"
      >
        <svg viewBox="0 0 64 64" className="w-4/5 h-4/5">
          {/* Tai thỏ */}
          <ellipse cx="22" cy="16" rx="6" ry="14" fill="#fff" stroke="#e11d48" strokeWidth="3" />
          <ellipse cx="22" cy="16" rx="3" ry="9" fill="#fda4af" />
          <ellipse cx="42" cy="16" rx="6" ry="14" fill="#fff" stroke="#e11d48" strokeWidth="3" />
          <ellipse cx="42" cy="16" rx="3" ry="9" fill="#fda4af" />
          {/* Khuôn mặt thỏ */}
          <circle cx="32" cy="39" r="17" fill="#fff" stroke="#e11d48" strokeWidth="3" />
          {/* Má hồng */}
          <circle cx="21" cy="42" r="3.5" fill="#fda4af" />
          <circle cx="43" cy="42" r="3.5" fill="#fda4af" />
          {/* Mắt */}
          <circle cx="25" cy="36" r="2.8" fill="#1e293b" />
          <circle cx="39" cy="36" r="2.8" fill="#1e293b" />
          {/* Mũi & miệng */}
          <polygon points="32,42 29,39 35,39" fill="#f43f5e" />
          <path d="M29 45 Q32 48 35 45" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (mascot === 'bear') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-full bg-sky-100 border-2 border-sky-400 shadow-sm ${sizeCls} ${className}`}
        aria-label="Linh vật Đội Gấu"
      >
        <svg viewBox="0 0 64 64" className="w-4/5 h-4/5">
          {/* Tai gấu tròn */}
          <circle cx="17" cy="20" r="8" fill="#d97706" stroke="#78350f" strokeWidth="3" />
          <circle cx="17" cy="20" r="4" fill="#fde68a" />
          <circle cx="47" cy="20" r="8" fill="#d97706" stroke="#78350f" strokeWidth="3" />
          <circle cx="47" cy="20" r="4" fill="#fde68a" />
          {/* Đầu gấu */}
          <circle cx="32" cy="36" r="19" fill="#f59e0b" stroke="#78350f" strokeWidth="3" />
          {/* Mõm sáng */}
          <ellipse cx="32" cy="41" rx="8" ry="6.5" fill="#fef3c7" />
          {/* Mắt */}
          <circle cx="24" cy="32" r="2.8" fill="#1e293b" />
          <circle cx="40" cy="32" r="2.8" fill="#1e293b" />
          {/* Mũi & miệng */}
          <ellipse cx="32" cy="39" rx="3.5" ry="2.5" fill="#451a03" />
          <path d="M29 44 Q32 47 35 44" fill="none" stroke="#451a03" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  // Linh vật Mèo
  return (
    <div
      className={`inline-flex items-center justify-center rounded-full bg-amber-100 border-2 border-amber-400 shadow-sm ${sizeCls} ${className}`}
      aria-label="Linh vật Đội Mèo"
    >
      <svg viewBox="0 0 64 64" className="w-4/5 h-4/5">
        {/* Tai mèo nhọn */}
        <polygon points="15,30 17,12 29,23" fill="#fbbf24" stroke="#92400e" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="49,30 47,12 35,23" fill="#fbbf24" stroke="#92400e" strokeWidth="3" strokeLinejoin="round" />
        {/* Mặt mèo */}
        <circle cx="32" cy="37" r="18" fill="#fde68a" stroke="#92400e" strokeWidth="3" />
        {/* Mắt */}
        <circle cx="25" cy="34" r="2.8" fill="#1e293b" />
        <circle cx="39" cy="34" r="2.8" fill="#1e293b" />
        {/* Râu mèo */}
        <line x1="12" y1="37" x2="21" y2="38" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
        <line x1="12" y1="42" x2="21" y2="41" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
        <line x1="52" y1="37" x2="43" y2="38" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
        <line x1="52" y1="42" x2="43" y2="41" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
        {/* Mũi & miệng */}
        <polygon points="32,40 29,37 35,37" fill="#f43f5e" />
        <path d="M29 43 Q32 46 35 43" fill="none" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </div>
  );
};
