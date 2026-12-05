export type CharacterState =
  | 'IDLE'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'SLEEPING'
  | 'OFFLINE';

export type NavSection = 'HOME' | 'CHAT' | 'MEMORY' | 'AUTOMATION' | 'SETTINGS';

export type PersonalityMode = 'gf' | 'professional' | 'assistant';

export type ModelOption = 'native_audio' | 'flash_live' | 'pro_audio';

export type AccentTone = 'teal' | 'cyan' | 'ice';

export type OutfitId = 'casual' | 'cozy' | 'cyber' | 'evening';

export type CharacterViewMode = 'full3d' | 'portrait';

export type VoiceName =
  | 'Aoede'
  | 'Charon'
  | 'Kore'
  | 'Fenrir'
  | 'Puck'
  | 'Leda'
  | 'Orus'
  | 'Zephyr';

export interface PrimeContact {
  id: string;
  name: string;
  number: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: number;
  actionUrl?: string;
  actionLabel?: string;
}

export interface AppCommand {
  type: string;
  params: Record<string, string>;
}

export interface MoshiSettings {
  userName: string;
  modelOption: ModelOption;
  voice: VoiceName;
  personality: PersonalityMode;
  primeContacts: PrimeContact[];
  wakeWordEnabled: boolean;
  overlayEnabled: boolean;
  accentTone: AccentTone;
  reducedMotion: boolean;
  outfit: OutfitId;
  characterView: CharacterViewMode;
}

export interface DeviceState {
  volume: number; // 0 to 100
  flashlightOn: boolean;
  wifiOn: boolean;
  bluetoothOn: boolean;
  activeApp: string | null;
}

export interface CharacterLayerAsset {
  id: string;
  src: string;
  zIndex?: number;
  opacity?: number;
}

export interface CharacterAssetConfig {
  baseImageUrl?: string;
  layers?: CharacterLayerAsset[];
  expression?: 'neutral' | 'warm' | 'attentive' | 'curious' | 'resting';
  lipSyncLevel?: number; // 0..1 reserved for Phase 3 lip sync
}

export const OUTFIT_OPTIONS: {
  value: OutfitId;
  label: string;
  description: string;
  swatchHex: string;
}[] = [
  {
    value: 'casual',
    label: 'Signature',
    description: 'Cream clasp top & pleated skirt',
    swatchHex: '#E5E7EB',
  },
  {
    value: 'cozy',
    label: 'Cozy Knit',
    description: 'Teal-slate cardigan & sneakers',
    swatchHex: '#5EEAD4',
  },
  {
    value: 'cyber',
    label: 'Cyber Tech',
    description: 'Cropped techwear jacket & cyan trim',
    swatchHex: '#22D3EE',
  },
  {
    value: 'evening',
    label: 'Midnight Gown',
    description: 'Pearl & teal evening dress',
    swatchHex: '#38BDF8',
  },
];

export const MODEL_OPTIONS: { value: ModelOption; label: string }[] = [
  { value: 'native_audio', label: 'Native Audio (Human Voice)' },
  { value: 'flash_live', label: 'Flash Live (Fast)' },
  { value: 'pro_audio', label: 'Pro Audio Dialog' },
];

export const VOICE_OPTIONS: { value: VoiceName; label: string }[] = [
  { value: 'Aoede', label: 'Aoede (Female)' },
  { value: 'Charon', label: 'Charon (Male)' },
  { value: 'Kore', label: 'Kore (Female)' },
  { value: 'Fenrir', label: 'Fenrir (Male)' },
  { value: 'Puck', label: 'Puck (Male)' },
  { value: 'Leda', label: 'Leda (Female)' },
  { value: 'Orus', label: 'Orus (Male)' },
  { value: 'Zephyr', label: 'Zephyr (Female)' },
];
