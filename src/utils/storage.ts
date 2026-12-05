import type { MyraSettings } from '../types/myra';

const STORAGE_KEY = 'myra_prefs';

export const DEFAULT_SETTINGS: MyraSettings = {
  userName: 'Sir',
  modelOption: 'native_audio',
  voice: 'Aoede',
  personality: 'gf',
  primeContacts: [],
  wakeWordEnabled: false,
  overlayEnabled: false,
};

export function loadSettings(): MyraSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MyraSettings>;
    return {
      userName: typeof parsed.userName === 'string' && parsed.userName.trim() ? parsed.userName : 'Sir',
      modelOption: parsed.modelOption ?? 'native_audio',
      voice: parsed.voice ?? 'Aoede',
      personality: parsed.personality ?? 'gf',
      primeContacts: Array.isArray(parsed.primeContacts) ? parsed.primeContacts : [],
      wakeWordEnabled: Boolean(parsed.wakeWordEnabled),
      overlayEnabled: Boolean(parsed.overlayEnabled),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: MyraSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('[MYRA storage] Failed to persist settings:', err);
  }
}
