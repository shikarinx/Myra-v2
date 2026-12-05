import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { OrbCanvas } from './OrbCanvas';
import type { OrbState } from '../types/myra';

interface FloatingOrbOverlayProps {
  orbState: OrbState;
  amplitude: number;
  onActivate: () => void;
  onClose: () => void;
}

export const FloatingOrbOverlay: React.FC<FloatingOrbOverlayProps> = ({
  orbState,
  amplitude,
  onActivate,
  onClose,
}) => {
  const [position, setPosition] = useState({ x: 24, y: 96 });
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
    const maxX = Math.max(16, window.innerWidth - 176);
    const maxY = Math.max(16, window.innerHeight - 176);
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
      className="fixed top-0 left-0 z-50 w-[160px] h-[160px] rounded-full bg-[#050505]/95 border border-[#FF1744]/60 shadow-[0_0_28px_rgba(255,23,68,0.28)] select-none touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
      role="dialog"
      aria-label="MYRA Floating Orb Overlay"
    >
      <OrbCanvas state={orbState} size={132} amplitude={amplitude} />
      <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-bold tracking-[0.2em] text-[#FF1744]">
        MYRA
      </span>
      <button
        type="button"
        data-close-overlay="true"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close overlay"
        className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-[#111111] border border-[#333333] text-[#EEEEEE] hover:text-[#FF1744] hover:border-[#FF1744] flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
