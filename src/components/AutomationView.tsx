import React from 'react';
import {
  CalendarClock,
  ExternalLink,
  Layers,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { MOSHI_GLASS_PANEL } from '../theme/moshiTheme';

interface AutomationViewProps {
  onRunCommand: (commandText: string) => void;
}

const SUPPORTED_WEB_COMMANDS = [
  {
    label: 'Open YouTube',
    command: 'open YouTube',
    note: 'Generates a web launch link in Chat',
  },
  {
    label: 'Call Prime Contact #1',
    command: 'call close friend',
    note: 'Resolves your first Prime Contact to a tel: link',
  },
  {
    label: 'SMS Prime Contact #1',
    command: 'sms close friend',
    note: 'Opens an sms: draft link for your contact',
  },
  {
    label: 'Increase Voice Volume',
    command: 'volume up',
    note: 'Adjusts in-browser playback volume',
  },
];

const PLANNED_NATIVE_AUTOMATION = [
  {
    title: 'Multi-Step Voice Routines',
    phase: 'Phase 10',
    description:
      'Chained actions with step status, failure recovery, and pre-action confirmation.',
  },
  {
    title: 'Scheduled Tasks & Reminders',
    phase: 'Phase 10',
    description:
      'Background Android WorkManager routines with explicit user scheduling.',
  },
  {
    title: 'Android Accessibility Screen Control',
    phase: 'Phase 7',
    description:
      'Native AccessibilityService tap, scroll, type, and screen reading across installed apps.',
  },
];

export const AutomationView: React.FC<AutomationViewProps> = ({
  onRunCommand,
}) => {
  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-24 md:py-8 space-y-6">
      <header>
        <h1 className="text-xl font-bold text-slate-100">Automation</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Available browser commands and upcoming native Android task modules
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Available Web Commands */}
        <section className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ExternalLink className="w-4 h-4 text-teal-300 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-100">
                Active Quick Commands
              </h2>
            </div>
            <span className="text-xs font-mono text-teal-300">Working</span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            These commands currently run in the web preview through the local
            command parser and open in Chat.
          </p>

          <div className="space-y-2.5">
            {SUPPORTED_WEB_COMMANDS.map((item) => (
              <button
                key={item.command}
                type="button"
                onClick={() => onRunCommand(item.command)}
                className="w-full min-h-[56px] px-4 py-3 rounded-2xl bg-[#070D14]/70 border border-white/10 hover:border-teal-400/40 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100 truncate">
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {item.note}
                  </p>
                </div>
                <Play className="w-4 h-4 text-teal-300 shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* Planned Routines & Android Automation */}
        <section className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="w-4 h-4 text-amber-300 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-100">
                Routines &amp; Native Automation
              </h2>
            </div>
            <span className="text-xs font-mono text-amber-300">
              Not Implemented Yet
            </span>
          </div>

          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-4 flex items-start gap-3">
            <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">
              Multi-step routines, scheduled background tasks, and native
              Android Accessibility automation are not implemented in Phase 2
              and will be added in Phases 7 and 10.
            </p>
          </div>

          <div className="space-y-2.5">
            {PLANNED_NATIVE_AUTOMATION.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl bg-[#070D14]/65 border border-white/10 p-4 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {item.phase}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
