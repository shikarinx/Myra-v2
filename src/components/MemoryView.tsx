import React from 'react';
import { Brain, Clock, Database, Trash2, Users } from 'lucide-react';
import { MOSHI_GLASS_PANEL } from '../theme/moshiTheme';
import type { ChatMessage, MoshiSettings } from '../types/moshi';

interface MemoryViewProps {
  messages: ChatMessage[];
  settings: MoshiSettings;
  migratedFromLegacy: boolean;
  onClearSession: () => void;
  onOpenSettings: () => void;
}

export const MemoryView: React.FC<MemoryViewProps> = ({
  messages,
  settings,
  migratedFromLegacy,
  onClearSession,
  onOpenSettings,
}) => {
  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-24 md:py-8 space-y-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Memory</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Temporary session context vs. planned persistent memory
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearSession}
            className="min-h-[44px] px-3.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium text-slate-300 hover:border-teal-400/40 hover:text-teal-200 inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Session</span>
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Session Memory (Active in RAM) */}
        <section className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-teal-300 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-100">
                Current Session Context
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-teal-300">
              {messages.length} turns
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Temporary conversation history kept in active memory for this
            browser session. Reloading the page clears this buffer.
          </p>

          {messages.length === 0 ? (
            <div className="rounded-2xl bg-[#070D14]/65 border border-white/10 p-5 text-center text-xs text-slate-400">
              No session turns recorded yet. Start talking or chatting with
              MOSHI to populate session context.
            </div>
          ) : (
            <div className="myra-scroll max-h-64 overflow-y-auto space-y-2 pr-1">
              {messages.slice(-12).map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-xl bg-[#070D14]/70 border border-white/10 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                    <span className={msg.isUser ? 'text-cyan-300' : 'text-teal-300'}>
                      {msg.isUser ? settings.userName : 'MOSHI'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-slate-200 leading-relaxed break-words">
                    {msg.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Persistent Long-Term Memory (Phase 9 Planned) */}
        <section className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-amber-300 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-100">
                Persistent Long-Term Memory
              </h2>
            </div>
            <span className="text-xs font-mono text-amber-300">
              Phase 9 Planned
            </span>
          </div>

          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
              <Brain className="w-4 h-4 shrink-0" />
              <span>Not implemented yet</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Cross-session long-term memory, encrypted local storage (Android
              Room + Keystore), and memory editing/deletion will be built in
              Phase 9. MOSHI does not save conversation memories across reloads
              yet.
            </p>
          </div>

          {/* Real saved browser preferences */}
          <div className="rounded-2xl bg-[#070D14]/65 border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                <Users className="w-4 h-4 text-teal-300" />
                <span>Saved Local Preferences</span>
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-xs text-teal-300 hover:text-teal-200 underline underline-offset-2 cursor-pointer"
              >
                Edit in Settings
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-400">User Name</p>
                <p className="text-slate-100 font-medium mt-0.5 truncate">
                  {settings.userName}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Prime Contacts</p>
                <p className="text-slate-100 font-mono tabular-nums mt-0.5">
                  {settings.primeContacts.length} saved
                </p>
              </div>
            </div>

            {migratedFromLegacy && (
              <p className="text-[11px] text-teal-300/90">
                Existing MYRA preferences and Prime Contacts were safely
                migrated to MOSHI storage.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
