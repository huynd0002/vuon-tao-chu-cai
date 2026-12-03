import React, { useEffect, useState } from 'react';
import { TREE_APPLE_SLOTS } from '../../core/constants';
import { getAssetUrl } from '../../core/assetUrl';
import { AppleItem, LetterStyle, TreeIndex } from '../../types/game';
import { AppleSvg } from './AppleSvg';

interface FallingLeafPuff {
  id: string;
  xPercent: number;
  yPercent: number;
}

interface TreeSvgProps {
  treeIndex: TreeIndex;
  label: string;
  apples: AppleItem[];
  letterStyle?: LetterStyle;
  selectedAppleId?: string | null;
  draggingAppleId?: string | null;
  sendingAppleId?: string | null;
  wrongAppleId?: string | null;
  hiddenAppleIds?: Set<string>;
  reduceMotion?: boolean;
  interactive?: boolean;
  onApplePointerDown?: (apple: AppleItem, e: React.PointerEvent<HTMLButtonElement>) => void;
  registerAppleElement?: (appleId: string, el: HTMLElement | null) => void;
}

export const TreeSvg: React.FC<TreeSvgProps> = ({
  label,
  apples,
  letterStyle = 'serif-i',
  selectedAppleId,
  draggingAppleId,
  sendingAppleId,
  wrongAppleId,
  hiddenAppleIds,
  reduceMotion = false,
  interactive = false,
  onApplePointerDown,
  registerAppleElement,
}) => {
  const [hoveredAppleId, setHoveredAppleId] = useState<string | null>(null);
  const [rustlingIds, setRustlingIds] = useState<Record<string, boolean>>({});
  const [leafPuffs, setLeafPuffs] = useState<FallingLeafPuff[]>([]);

  const unharvestedApples = apples.filter(
    (a) => a.harvestedBy === null && !hiddenAppleIds?.has(a.id)
  );
  const treeImgUrl = getAssetUrl('apple-tree.png');

  // Tạo hiệu ứng 3 chiếc lá xanh rơi xoay nhẹ từ vị trí quả táo vừa được nhấc khỏi cành
  const spawnLeafPuff = (slotIndex: number) => {
    if (reduceMotion) return;
    const slot = TREE_APPLE_SLOTS[slotIndex] || TREE_APPLE_SLOTS[0];
    const puffId = `leaf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setLeafPuffs((prev) => [
      ...prev.slice(-4),
      { id: puffId, xPercent: slot.xPercent, yPercent: slot.yPercent },
    ]);
    setTimeout(() => {
      setLeafPuffs((prev) => prev.filter((p) => p.id !== puffId));
    }, 700);
  };

  // Hiệu ứng quả rung/rụng nhẹ random vài quả với tỉ lệ ~0.01 để cây táo sống động
  useEffect(() => {
    if (reduceMotion) return;
    const interval = setInterval(() => {
      const triggered: string[] = [];
      for (const a of apples) {
        if (a.harvestedBy === null && Math.random() < 0.01) {
          triggered.push(a.id);
        }
      }
      if (triggered.length > 0) {
        setRustlingIds((prev) => {
          const next = { ...prev };
          triggered.forEach((id) => {
            next[id] = true;
          });
          return next;
        });
        setTimeout(() => {
          setRustlingIds((prev) => {
            const next = { ...prev };
            triggered.forEach((id) => {
              delete next[id];
            });
            return next;
          });
        }, 780);
      }
    }, 320);

    return () => clearInterval(interval);
  }, [apples, reduceMotion]);

  return (
    <div
      style={{
        width: 'clamp(115px, min(31vw, 56dvh), 580px)',
      }}
      className="relative flex flex-col items-center mx-auto select-none"
    >
      <div className="relative w-full aspect-[10/9]">
        <img
          src={treeImgUrl}
          alt={label}
          draggable={false}
          decoding="async"
          className="w-full h-full object-contain drop-shadow-xl pointer-events-none select-none scale-112 origin-bottom"
        />

        {/* Vùng tán lá mở rộng chứa 10 vị trí treo quả táo rời rạc */}
        <div className="absolute inset-x-[3%] top-[1%] bottom-[25%]">
          {unharvestedApples.map((apple) => {
            const slot = TREE_APPLE_SLOTS[apple.slotIndex] || TREE_APPLE_SLOTS[0];
            const isDragging = draggingAppleId === apple.id;
            const isSelected = selectedAppleId === apple.id;
            const isHovered = hoveredAppleId === apple.id;
            const isSending = sendingAppleId === apple.id;
            const isWrong = wrongAppleId === apple.id;
            const isRustling = Boolean(rustlingIds[apple.id]) && !isDragging;

            return (
              <button
                key={apple.id}
                ref={(el) => registerAppleElement?.(apple.id, el)}
                type="button"
                disabled={!interactive || isSending}
                onPointerEnter={() => {
                  if (interactive) setHoveredAppleId(apple.id);
                }}
                onPointerLeave={() => {
                  setHoveredAppleId((prev) => (prev === apple.id ? null : prev));
                }}
                onPointerDown={(e) => {
                  if (!interactive) return;
                  setHoveredAppleId(apple.id);
                  spawnLeafPuff(apple.slotIndex);
                  onApplePointerDown?.(apple, e);
                }}
                style={{
                  left: `${slot.xPercent}%`,
                  top: `${slot.yPercent}%`,
                  width: '15.5%',
                  minWidth: '38px',
                  aspectRatio: '1 / 1',
                  transform: 'translate(-50%, -50%)',
                  opacity: isDragging ? 0.35 : 1,
                }}
                className={`absolute p-0.5 flex items-center justify-center rounded-full focus:outline-none ${
                  interactive ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                }`}
                aria-label={`Quả táo chữ ${apple.letter}`}
              >
                <div className={`w-full h-full ${isRustling ? 'animate-apple-rustle' : ''}`}>
                  <AppleSvg
                    letter={apple.letter}
                    letterStyle={letterStyle}
                    isSelected={isSelected}
                    isPressedGlow={isDragging || isSelected || isHovered}
                    isSending={isSending}
                    isWrongShake={isWrong}
                    sizeClass="w-full h-full"
                  />
                </div>
              </button>
            );
          })}

          {/* Hiệu ứng 3 chiếc lá xanh nhỏ bung nhẹ xoay tròn rơi xuống khi nhấc quả táo */}
          {leafPuffs.map((puff) => (
            <div
              key={puff.id}
              style={{
                left: `${puff.xPercent}%`,
                top: `${puff.yPercent}%`,
              }}
              className="pointer-events-none absolute z-30"
              aria-hidden="true"
            >
              {[
                { lx: '-22px', delay: '0ms', color: '#22c55e' },
                { lx: '18px', delay: '60ms', color: '#4ade80' },
                { lx: '-4px', delay: '120ms', color: '#16a34a' },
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
          ))}
        </div>
      </div>
    </div>
  );
};
