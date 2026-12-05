import {
  MODEL_OPTIONS,
  OUTFIT_OPTIONS,
  VOICE_OPTIONS,
  type AccentTone,
  type CharacterViewMode,
  type ModelOption,
  type MoshiSettings,
  type OutfitId,
  type PersonalityMode,
  type PrimeContact,
  type VoiceName,
} from '../types/moshi';

const MOSHI_STORAGE_KEY = 'moshi_prefs';
const LEGACY_MYRA_STORAGE_KEY = 'myra_prefs';

const VALID_MODELS = new Set<ModelOption>(MODEL_OPTIONS.map((m) => m.value));
const VALID_VOICES = new Set<VoiceName>(VOICE_OPTIONS.map((v) => v.value));
const VALID_PERSONALITIES = new Set<PersonalityMode>([
  'gf',
  'professional',
  'assistant',
]);
const VALID_ACCENTS = new Set<AccentTone>(['teal', 'cyan', 'ice']);
const VALID_OUTFITS = new Set<OutfitId>(OUTFIT_OPTIONS.map((o) => o.value));
const VALID_CHARACTER_VIEWS = new Set<CharacterViewMode>(['full3d', 'portrait']);

export const DEFAULT_SETTINGS: MoshiSettings = {
  userName: 'Sir',
  modelOption: 'native_audio',
  voice: 'Aoede',
  personality: 'gf',
  primeContacts: [],
  wakeWordEnabled: false,
  overlayEnabled: false,
  accentTone: 'teal',
  reducedMotion: false,
  outfit: 'casual',
  characterView: 'full3d',
};

export interface StorageLoadResult {
  settings: MoshiSettings;
  migratedFromLegacy: boolean;
}

function sanitizeContacts(raw: unknown): PrimeContact[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const clean: PrimeContact[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Partial<PrimeContact>;
    const name = typeof record.name === 'string' ? record.name.trim() : '';
    const number = typeof record.number === 'string' ? record.number.trim() : '';
    if (!name || !number) continue;

    const dedupeKey = `${name.toLowerCase()}::${number.replace(/\s+/g, '')}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    clean.push({
      id:
        typeof record.id === 'string' && record.id.trim()
          ? record.id
          : `${Date.now()}-${clean.length}`,
      name,
      number,
    });
  }
  return clean;
}

function normalizeSettings(raw: unknown): MoshiSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  const parsed = raw as Partial<MoshiSettings> & Record<string, unknown>;

  const modelOption = VALID_MODELS.has(parsed.modelOption as ModelOption)
    ? (parsed.modelOption as ModelOption)
    : DEFAULT_SETTINGS.modelOption;

  const voice = VALID_VOICES.has(parsed.voice as VoiceName)
    ? (parsed.voice as VoiceName)
    : DEFAULT_SETTINGS.voice;

  const personality = VALID_PERSONALITIES.has(parsed.personality as PersonalityMode)
    ? (parsed.personality as PersonalityMode)
    : DEFAULT_SETTINGS.personality;

  const accentTone = VALID_ACCENTS.has(parsed.accentTone as AccentTone)
    ? (parsed.accentTone as AccentTone)
    : DEFAULT_SETTINGS.accentTone;

  const outfit = VALID_OUTFITS.has(parsed.outfit as OutfitId)
    ? (parsed.outfit as OutfitId)
    : DEFAULT_SETTINGS.outfit;

  const characterView = VALID_CHARACTER_VIEWS.has(
    parsed.characterView as CharacterViewMode
  )
    ? (parsed.characterView as CharacterViewMode)
    : DEFAULT_SETTINGS.characterView;

  return {
    userName:
      typeof parsed.userName === 'string' && parsed.userName.trim()
        ? parsed.userName.trim()
        : DEFAULT_SETTINGS.userName,
    modelOption,
    voice,
    personality,
    primeContacts: sanitizeContacts(parsed.primeContacts),
    wakeWordEnabled: Boolean(parsed.wakeWordEnabled),
    overlayEnabled: Boolean(parsed.overlayEnabled),
    accentTone,
    reducedMotion: Boolean(parsed.reducedMotion),
    outfit,
    characterView,
  };
}

export function loadSettingsWithMeta(): StorageLoadResult {
  try {
    const moshiRaw = window.localStorage.getItem(MOSHI_STORAGE_KEY);
    if (moshiRaw) {
      const parsed = JSON.parse(moshiRaw) as unknown;
      return {
        settings: normalizeSettings(parsed),
        migratedFromLegacy: false,
      };
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_MYRA_STORAGE_KEY);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw) as unknown;
      const migrated = normalizeSettings(parsedLegacy);
      try {
        window.localStorage.setItem(MOSHI_STORAGE_KEY, JSON.stringify(migrated));
      } catch {
        // Non-fatal if storage write fails; return migrated settings in memory
      }
      return {
        settings: migrated,
        migratedFromLegacy: true,
      };
    }

    return {
      settings: DEFAULT_SETTINGS,
      migratedFromLegacy: false,
    };
  } catch {
    return {
      settings: DEFAULT_SETTINGS,
      migratedFromLegacy: false,
    };
  }
}

export function loadSettings(): MoshiSettings {
  return loadSettingsWithMeta().settings;
}

export function saveSettings(settings: MoshiSettings): void {
  try {
    const normalized = normalizeSettings(settings);
    window.localStorage.setItem(MOSHI_STORAGE_KEY, JSON.stringify(normalized));
  } catch (err) {
    console.error('[MOSHI storage] Failed to persist settings:', err);
  }
}
