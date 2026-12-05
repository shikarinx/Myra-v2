import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { CharacterState, CharacterViewMode, OutfitId } from '../types/moshi';
import { MoshiCharacter } from './MoshiCharacter';

interface FloatingOrbOverlayProps {
  characterState: CharacterState;
  amplitude: number;
  outfit?: OutfitId;
  characterView?: CharacterViewMode;
  reducedMotion?: boolean;
  onActivate: () => void;
  onClose: () => void;
}

export const FloatingOrbOverlay: React.FC<FloatingOrbOverlayProps> = ({
  characterState,
  amplitude,
  outfit = 'casual',
  characterView = 'full3d',
  reducedMotion = false,
  onActivate,
  onClose,
}) => {
  const [position, setPosition] = useState({ x: 20, y: 88 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-close-overlay="true"]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: position.x,
      origY: position.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      dragRef.current.moved = true;
    }
    const maxX = Math.max(16, window.innerWidth - 136);
    const maxY = Math.max(16, window.innerHeight - 136);
    setPosition({
      x: Math.min(maxX, Math.max(16, dragRef.current.origX + dx)),
      y: Math.min(maxY, Math.max(16, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    if (dragRef.current && !dragRef.current.moved) {
      onActivate();
    }
    dragRef.current = null;
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
      }}
      className="fixed top-0 left-0 z-50 w-[116px] h-[116px] rounded-full bg-[#081018]/90 backdrop-blur-md border border-teal-400/35 shadow-[0_12px_32px_rgba(0,0,0,0.5)] select-none touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
      role="dialog"
      aria-label="MOSHI Floating Companion Preview"
    >
      <MoshiCharacter
        state={characterState}
        amplitude={amplitude}
        outfit={outfit}
        viewMode={characterView}
        reducedMotion={reducedMotion}
        variant="compact"
      />
      <button
        type="button"
        data-close-overlay="true"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close overlay"
        className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-[#0D151E] border border-white/15 text-slate-200 hover:text-teal-300 hover:border-teal-400/50 flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
