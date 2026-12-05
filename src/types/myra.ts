export type OrbState = 'IDLE' | 'LISTENING' | 'SPEAKING' | 'THINKING' | 'ACTIVE';

export type PersonalityMode = 'gf' | 'professional' | 'assistant';

export type ModelOption = 'native_audio' | 'flash_live' | 'pro_audio';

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

export interface MyraSettings {
  userName: string;
  modelOption: ModelOption;
  voice: VoiceName;
  personality: PersonalityMode;
  primeContacts: PrimeContact[];
  wakeWordEnabled: boolean;
  overlayEnabled: boolean;
}

export interface DeviceState {
  volume: number; // 0 to 100
  flashlightOn: boolean;
  wifiOn: boolean;
  bluetoothOn: boolean;
  activeApp: string | null;
}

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
