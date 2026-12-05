import React from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Square,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  CHARACTER_STATE_META,
  MOSHI_GLASS_PANEL,
} from '../theme/moshiTheme';
import type {
  AccentTone,
  CharacterState,
  CharacterViewMode,
  ChatMessage,
  OutfitId,
} from '../types/moshi';
import { MoshiCharacter } from './MoshiCharacter';
import { WaveformCanvas } from './WaveformCanvas';

interface MoshiHomeProps {
  characterState: CharacterState;
  amplitude: number;
  statusText: string;
  isActive: boolean;
  isMuted: boolean;
  isOnline: boolean;
  hasApiKey: boolean | null;
  micPermission: 'granted' | 'denied' | 'prompt' | 'unknown';
  isSleeping: boolean;
  reducedMotion: boolean;
  outfit: OutfitId;
  characterView: CharacterViewMode;
  accentTone: AccentTone;
  lastMessage?: ChatMessage;
  onSelectOutfit: (outfit: OutfitId) => void;
  onSwitchCharacterView: (mode: CharacterViewMode) => void;
  onToggleMic: () => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
  onToggleSleep: () => void;
  onOpenChat: () => void;
  onMicPointerDown: () => void;
  onMicPointerUp: () => void;
  onMicPointerCancel: () => void;
}

export const MoshiHome: React.FC<MoshiHomeProps> = ({
  characterState,
  amplitude,
  statusText,
  isActive,
  isMuted,
  isOnline,
  hasApiKey,
  micPermission,
  isSleeping,
  reducedMotion,
  outfit,
  characterView,
  accentTone,
  lastMessage,
  onSelectOutfit,
  onSwitchCharacterView,
  onToggleMic,
  onToggleMute,
  onInterrupt,
  onToggleSleep,
  onOpenChat,
  onMicPointerDown,
  onMicPointerUp,
  onMicPointerCancel,
}) => {
  const stateMeta = CHARACTER_STATE_META[characterState];

  const connectionLabel = !isOnline
    ? 'Offline'
    : hasApiKey === false
      ? 'API Key Missing'
      : 'Online';

  const micLabel = isMuted
    ? 'Muted'
    : isActive
      ? 'Mic Active'
      : micPermission === 'denied'
        ? 'Mic Blocked'
        : micPermission === 'granted'
          ? 'Mic Ready'
          : 'Mic Standby';

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-24 md:py-8 flex flex-col gap-6">
      {/* Compact Top Header */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="md:hidden text-lg font-extrabold tracking-[0.26em] text-teal-300 whitespace-nowrap">
            MOSHI
          </span>
          <span className="hidden md:inline text-sm font-semibold text-slate-200 whitespace-nowrap">
            Companion Stage
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 ${
              isOnline && hasApiKey !== false
                ? 'text-teal-300'
                : 'text-amber-300'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span>{connectionLabel}</span>
          </span>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <span className="text-slate-300">{micLabel}</span>
        </div>
      </header>

      {/* Main Responsive Layout: Mobile vertical companion stage -> Desktop 2-column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Character Display Area */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center">
          <MoshiCharacter
            state={characterState}
            amplitude={amplitude}
            viewMode={characterView}
            outfit={outfit}
            accentTone={accentTone}
            reducedMotion={reducedMotion}
            onSelectOutfit={onSelectOutfit}
            onSwitchViewMode={onSwitchCharacterView}
            onClick={() => {
              if (isSleeping) {
                onToggleSleep();
              } else {
                onToggleMic();
              }
            }}
          />
        </div>

        {/* Companion Controls & Conversation Shortcut */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-4`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">Companion State</p>
                <p className={`text-lg font-semibold ${stateMeta.textClass}`}>
                  {stateMeta.label}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleSleep}
                className="min-h-[44px] px-3.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium text-slate-200 hover:border-teal-400/40 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isSleeping ? (
                  <>
                    <Sun className="w-4 h-4 text-teal-300" />
                    <span>Wake</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-slate-400" />
                    <span>Rest</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-col items-center py-2">
              <WaveformCanvas
                amplitude={amplitude}
                active={isActive || characterState === 'SPEAKING'}
                width={220}
                height={38}
                accentRgb="45, 212, 191"
              />
              <p className="text-xs text-slate-300 text-center mt-2">
                {statusText}
              </p>
            </div>

            {/* Primary Voice Controls */}
            <div className="flex items-center justify-center gap-4 pt-1">
              {isActive && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                    isMuted
                      ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                      : 'bg-white/5 border-white/15 text-slate-200 hover:border-teal-400/50'
                  }`}
                >
                  {isMuted ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>
              )}

              <button
                type="button"
                onPointerDown={onMicPointerDown}
                onPointerUp={onMicPointerUp}
                onPointerCancel={onMicPointerCancel}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onInterrupt();
                }}
                aria-label={isActive ? 'Stop listening' : 'Tap to speak'}
                className={`w-[72px] h-[72px] rounded-full border-2 flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                  isActive
                    ? 'bg-teal-400/20 border-teal-300 text-teal-200 shadow-[0_0_28px_rgba(45,212,191,0.32)]'
                    : 'bg-[#0B1722] border-teal-400/60 text-teal-300 hover:border-teal-300'
                }`}
              >
                <Mic className="w-7 h-7" />
              </button>

              {isActive && (
                <button
                  type="button"
                  onClick={onInterrupt}
                  aria-label="Interrupt MOSHI"
                  className="w-12 h-12 rounded-full bg-white/5 border border-white/15 text-slate-200 hover:border-teal-400/50 hover:text-teal-300 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              Tap microphone to start voice · Long press to interrupt
            </p>
          </div>

          {/* Conversation Shortcut Card */}
          <button
            type="button"
            onClick={onOpenChat}
            className={`${MOSHI_GLASS_PANEL} w-full rounded-2xl p-4 text-left hover:border-teal-400/40 transition-colors cursor-pointer flex items-center justify-between gap-4 min-h-[64px]`}
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-teal-300">
                Open Conversation
              </p>
              <p className="text-sm text-slate-200 truncate mt-0.5">
                {lastMessage
                  ? `${lastMessage.isUser ? 'You: ' : 'MOSHI: '}${lastMessage.text}`
                  : 'Type a message or voice command'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-400/10 border border-teal-400/25 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4 text-teal-300" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
