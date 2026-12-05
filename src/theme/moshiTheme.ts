import type { AccentTone, CharacterState } from '../types/moshi';

export interface CharacterStateTheme {
  label: string;
  subtitle: string;
  accentHex: string;
  glowClass: string;
  ringBorderClass: string;
  textClass: string;
}

export const CHARACTER_STATE_META: Record<CharacterState, CharacterStateTheme> = {
  IDLE: {
    label: 'Ready',
    subtitle: 'Tap the microphone to talk with MOSHI',
    accentHex: '#2DD4BF',
    glowClass: 'from-teal-400/20 via-cyan-400/10 to-transparent',
    ringBorderClass: 'border-teal-400/35',
    textClass: 'text-teal-300',
  },
  LISTENING: {
    label: 'Listening',
    subtitle: 'Listening to your voice',
    accentHex: '#22D3EE',
    glowClass: 'from-cyan-400/35 via-teal-400/15 to-transparent',
    ringBorderClass: 'border-cyan-400/70',
    textClass: 'text-cyan-300',
  },
  THINKING: {
    label: 'Thinking',
    subtitle: 'Processing your request',
    accentHex: '#38BDF8',
    glowClass: 'from-sky-400/30 via-cyan-400/15 to-transparent',
    ringBorderClass: 'border-sky-400/65',
    textClass: 'text-sky-300',
  },
  SPEAKING: {
    label: 'Speaking',
    subtitle: 'MOSHI is responding',
    accentHex: '#5EEAD4',
    glowClass: 'from-teal-300/35 via-emerald-400/15 to-transparent',
    ringBorderClass: 'border-teal-300/75',
    textClass: 'text-teal-200',
  },
  SLEEPING: {
    label: 'Resting',
    subtitle: 'Companion is resting — tap to wake',
    accentHex: '#64748B',
    glowClass: 'from-slate-500/15 via-slate-700/10 to-transparent',
    ringBorderClass: 'border-slate-600/45',
    textClass: 'text-slate-400',
  },
  OFFLINE: {
    label: 'Offline',
    subtitle: 'No network connection detected',
    accentHex: '#F59E0B',
    glowClass: 'from-amber-500/20 via-slate-800/10 to-transparent',
    ringBorderClass: 'border-amber-400/50',
    textClass: 'text-amber-300',
  },
};

export const ACCENT_TONE_STYLES: Record<
  AccentTone,
  {
    name: string;
    primaryHex: string;
    primaryText: string;
    primaryBg: string;
    primaryBorder: string;
    ringColor: string;
  }
> = {
  teal: {
    name: 'Aqua Teal',
    primaryHex: '#2DD4BF',
    primaryText: 'text-teal-300',
    primaryBg: 'bg-teal-400',
    primaryBorder: 'border-teal-400/40',
    ringColor: 'focus-visible:ring-teal-400',
  },
  cyan: {
    name: 'Cyan Mist',
    primaryHex: '#22D3EE',
    primaryText: 'text-cyan-300',
    primaryBg: 'bg-cyan-400',
    primaryBorder: 'border-cyan-400/40',
    ringColor: 'focus-visible:ring-cyan-400',
  },
  ice: {
    name: 'Glacier Sky',
    primaryHex: '#38BDF8',
    primaryText: 'text-sky-300',
    primaryBg: 'bg-sky-400',
    primaryBorder: 'border-sky-400/40',
    ringColor: 'focus-visible:ring-sky-400',
  },
};

export const MOSHI_GLASS_PANEL =
  'bg-[#0D151E]/75 backdrop-blur-md border border-teal-400/15';

export const MOSHI_GLASS_SUBTLE =
  'bg-[#0A1119]/65 backdrop-blur-sm border border-white/10';
