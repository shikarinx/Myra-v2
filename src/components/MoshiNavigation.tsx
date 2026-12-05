import React from 'react';
import {
  Brain,
  Home,
  MessageSquare,
  Settings,
  Workflow,
} from 'lucide-react';
import type { NavSection } from '../types/moshi';

interface MoshiNavigationProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  unreadCount?: number;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'HOME', label: 'Home', icon: Home },
  { id: 'CHAT', label: 'Chat', icon: MessageSquare },
  { id: 'MEMORY', label: 'Memory', icon: Brain },
  { id: 'AUTOMATION', label: 'Automation', icon: Workflow },
  { id: 'SETTINGS', label: 'Settings', icon: Settings },
];

export const MoshiNavigation: React.FC<MoshiNavigationProps> = ({
  activeSection,
  onSelect,
  unreadCount = 0,
}) => {
  return (
    <>
      {/* Desktop Left Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-60 md:shrink-0 md:flex-col md:justify-between bg-[#080F17]/90 backdrop-blur-md border-r border-teal-400/15 p-5"
      >
        <div>
          <div className="px-2 pt-1 pb-6">
            <span className="text-xl font-extrabold tracking-[0.26em] text-teal-300 whitespace-nowrap">
              MOSHI
            </span>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-teal-400/15 text-teal-200 border border-teal-400/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'CHAT' && unreadCount > 0 && (
                    <span className="text-xs font-mono tabular-nums text-teal-300">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <p className="px-2 text-xs text-slate-500">
          AI Companion · Web Preview
        </p>
      </aside>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#080F17]/90 backdrop-blur-md border-t border-teal-400/15 px-1"
      >
        <div className="grid grid-cols-5 h-full items-center max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] min-w-[44px] h-full flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-teal-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="text-[11px] font-medium leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
