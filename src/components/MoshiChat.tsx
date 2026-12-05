import React from 'react';
import { Mic, MicOff, Send, Square, Wifi, WifiOff } from 'lucide-react';
import { CHARACTER_STATE_META, MOSHI_GLASS_PANEL } from '../theme/moshiTheme';
import type { CharacterState, ChatMessage, DeviceState } from '../types/moshi';
import { ChatFeed } from './ChatFeed';
import { WaveformCanvas } from './WaveformCanvas';

interface MoshiChatProps {
  characterState: CharacterState;
  amplitude: number;
  statusText: string;
  isActive: boolean;
  isMuted: boolean;
  isOnline: boolean;
  messages: ChatMessage[];
  textInput: string;
  isSendingText: boolean;
  deviceState: DeviceState;
  onTextChange: (val: string) => void;
  onSendText: (e: React.FormEvent) => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
  onMicPointerDown: () => void;
  onMicPointerUp: () => void;
  onMicPointerCancel: () => void;
}

export const MoshiChat: React.FC<MoshiChatProps> = ({
  characterState,
  amplitude,
  statusText,
  isActive,
  isMuted,
  isOnline,
  messages,
  textInput,
  isSendingText,
  deviceState,
  onTextChange,
  onSendText,
  onToggleMute,
  onInterrupt,
  onMicPointerDown,
  onMicPointerUp,
  onMicPointerCancel,
}) => {
  const meta = CHARACTER_STATE_META[characterState];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-24 md:py-8 h-[calc(100vh-4rem)] md:h-screen flex flex-col gap-4">
      {/* Chat Header */}
      <header className="flex items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-lg font-bold text-slate-100">Chat &amp; Voice</h1>
          <p className="text-xs text-slate-400">
            <span className={meta.textClass}>{meta.label}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{statusText}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <WaveformCanvas
            amplitude={amplitude}
            active={isActive || characterState === 'SPEAKING'}
            width={96}
            height={28}
            accentRgb="45, 212, 191"
          />
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-mono ${
              isOnline ? 'text-teal-300' : 'text-amber-300'
            }`}
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span>{isOnline ? 'Live Ready' : 'Offline'}</span>
          </span>
        </div>
      </header>

      {/* Simulated Web Device State Indicators when toggled */}
      {(deviceState.flashlightOn ||
        !deviceState.wifiOn ||
        deviceState.bluetoothOn ||
        deviceState.activeApp) && (
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400 shrink-0">
          {deviceState.activeApp && <span>App: {deviceState.activeApp}</span>}
          {deviceState.flashlightOn && <span>Torch: ON (Simulated)</span>}
          {!deviceState.wifiOn && <span>Wi-Fi: OFF (Simulated)</span>}
          {deviceState.bluetoothOn && <span>Bluetooth: ON (Simulated)</span>}
        </div>
      )}

      {/* Scrollable Transcript Container */}
      <div
        className={`${MOSHI_GLASS_PANEL} flex-1 min-h-0 rounded-3xl p-3 sm:p-4 flex flex-col`}
      >
        <ChatFeed messages={messages} fillHeight />
      </div>

      {/* Input & Voice Controls */}
      <div className="shrink-0 space-y-3">
        <form onSubmit={onSendText} className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder="Message MOSHI or run a command (e.g. open YouTube)..."
            className="flex-1 min-h-[46px] px-4 rounded-2xl bg-[#0D151E]/85 border border-teal-400/20 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
          />
          <button
            type="submit"
            disabled={!textInput.trim() || isSendingText}
            aria-label="Send message"
            className="min-w-[46px] min-h-[46px] rounded-2xl bg-teal-400/15 border border-teal-400/35 text-teal-200 hover:bg-teal-400/25 disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center justify-center gap-4">
          {isActive && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isMuted
                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-300'
                  : 'bg-[#0D151E] border-white/15 text-slate-200 hover:border-teal-400/50'
              }`}
            >
              {isMuted ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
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
            className={`w-14 h-14 rounded-full border-2 flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
              isActive
                ? 'bg-teal-400/20 border-teal-300 text-teal-200 shadow-[0_0_20px_rgba(45,212,191,0.3)]'
                : 'bg-[#0B1722] border-teal-400/60 text-teal-300 hover:border-teal-300'
            }`}
          >
            <Mic className="w-5 h-5" />
          </button>

          {isActive && (
            <button
              type="button"
              onClick={onInterrupt}
              aria-label="Interrupt MOSHI"
              className="w-11 h-11 rounded-full bg-[#0D151E] border border-white/15 text-slate-200 hover:border-teal-400/50 hover:text-teal-300 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
