import React, { useEffect, useState } from 'react';
import { Check, PhoneIncoming, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { MOSHI_FULLBODY_OUTFITS } from '../assets/moshiCharacterAssets';
import { ACCENT_TONE_STYLES, MOSHI_GLASS_PANEL } from '../theme/moshiTheme';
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

interface SettingsModalProps {
  settings: MoshiSettings;
  micPermission: 'granted' | 'denied' | 'prompt' | 'unknown';
  speechSupported: boolean;
  isOnline: boolean;
  hasApiKey: boolean | null;
  onRequestMic: () => void;
  onSimulateIncomingCall: (callerName: string) => void;
  onSave: (next: MoshiSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  micPermission,
  speechSupported,
  isOnline,
  hasApiKey,
  onRequestMic,
  onSimulateIncomingCall,
  onSave,
}) => {
  const [userName, setUserName] = useState(settings.userName);
  const [modelOption, setModelOption] = useState<ModelOption>(settings.modelOption);
  const [voice, setVoice] = useState<VoiceName>(settings.voice);
  const [personality, setPersonality] = useState<PersonalityMode>(settings.personality);
  const [primeContacts, setPrimeContacts] = useState<PrimeContact[]>(settings.primeContacts);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(settings.wakeWordEnabled);
  const [overlayEnabled, setOverlayEnabled] = useState(settings.overlayEnabled);
  const [accentTone, setAccentTone] = useState<AccentTone>(settings.accentTone);
  const [reducedMotion, setReducedMotion] = useState(settings.reducedMotion);
  const [outfit, setOutfit] = useState<OutfitId>(settings.outfit);
  const [characterView, setCharacterView] = useState<CharacterViewMode>(
    settings.characterView
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');

  useEffect(() => {
    setUserName(settings.userName);
    setModelOption(settings.modelOption);
    setVoice(settings.voice);
    setPersonality(settings.personality);
    setPrimeContacts(settings.primeContacts);
    setWakeWordEnabled(settings.wakeWordEnabled);
    setOverlayEnabled(settings.overlayEnabled);
    setAccentTone(settings.accentTone);
    setReducedMotion(settings.reducedMotion);
    setOutfit(settings.outfit);
    setCharacterView(settings.characterView);
  }, [settings]);

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedNumber = newNumber.trim();
    if (!trimmedName || !trimmedNumber) return;
    setPrimeContacts((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmedName,
        number: trimmedNumber,
      },
    ]);
    setNewName('');
    setNewNumber('');
    setShowAddDialog(false);
  };

  const handleDeleteContact = (id: string) => {
    setPrimeContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      userName: userName.trim() || 'Sir',
      modelOption,
      voice,
      personality,
      primeContacts,
      wakeWordEnabled,
      overlayEnabled,
      accentTone,
      reducedMotion,
      outfit,
      characterView,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-24 md:py-8">
      <header className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Settings</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Voice, personality, appearance, connection, microphone, and privacy
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-300">
            <Check className="w-4 h-4" />
            <span>Saved</span>
          </span>
        )}
      </header>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Column 1: Identity, Voice, Personality & Appearance */}
          <div className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-5`}>
            <h2 className="text-sm font-semibold text-slate-100">
              Companion &amp; Voice
            </h2>

            <div>
              <label
                htmlFor="moshi-user-name"
                className="block text-xs text-slate-300 mb-1.5"
              >
                Your Name
              </label>
              <input
                id="moshi-user-name"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="How MOSHI addresses you"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/80 border border-white/10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
            </div>

            <div>
              <label
                htmlFor="moshi-model"
                className="block text-xs text-slate-300 mb-1.5"
              >
                AI Model Profile
              </label>
              <select
                id="moshi-model"
                value={modelOption}
                onChange={(e) => setModelOption(e.target.value as ModelOption)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/80 border border-white/10 text-sm text-slate-100 focus:outline-none focus:border-teal-400"
              >
                {MODEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0B141E]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="moshi-voice"
                className="block text-xs text-slate-300 mb-1.5"
              >
                Voice
              </label>
              <select
                id="moshi-voice"
                value={voice}
                onChange={(e) => setVoice(e.target.value as VoiceName)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/80 border border-white/10 text-sm text-slate-100 focus:outline-none focus:border-teal-400"
              >
                {VOICE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0B141E]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs text-slate-300 mb-2">
                Personality Mode
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'gf', label: 'Companion' },
                    { id: 'professional', label: 'Professional' },
                    { id: 'assistant', label: 'Assistant' },
                  ] as { id: PersonalityMode; label: string }[]
                ).map((mode) => {
                  const selected = personality === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPersonality(mode.id)}
                      className={`min-h-[44px] px-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-teal-400/20 border-teal-400/60 text-teal-200'
                          : 'bg-[#070D14]/75 border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Appearance & Wardrobe */}
            <div className="pt-1 space-y-4">
              <div>
                <span className="block text-xs text-slate-300 mb-2">
                  Character Presentation
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'full3d', label: 'Live 3D Full Body' },
                      { id: 'portrait', label: 'Expression Portrait' },
                    ] as { id: CharacterViewMode; label: string }[]
                  ).map((mode) => {
                    const active = characterView === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setCharacterView(mode.id)}
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-teal-400/20 border-teal-400/60 text-teal-200'
                            : 'bg-[#070D14]/75 border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs text-slate-300 mb-2">
                  Wardrobe Outfit
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {OUTFIT_OPTIONS.map((item) => {
                    const active = outfit === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setOutfit(item.value)}
                        className={`p-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                          active
                            ? 'bg-teal-400/20 border-teal-400/60 text-teal-100'
                            : 'bg-[#070D14]/75 border-white/10 text-slate-300 hover:border-teal-400/35'
                        }`}
                      >
                        <img
                          src={MOSHI_FULLBODY_OUTFITS[item.value]}
                          alt={item.label}
                          className="w-9 h-12 rounded-lg object-cover object-top bg-[#060A0F] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs text-slate-300 mb-2">
                  Lighting Accent
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['teal', 'cyan', 'ice'] as AccentTone[]).map((tone) => {
                    const active = accentTone === tone;
                    return (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setAccentTone(tone)}
                        className={`min-h-[44px] px-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-teal-400/20 border-teal-400/60 text-teal-200'
                            : 'bg-[#070D14]/75 border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {ACCENT_TONE_STYLES[tone].name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setReducedMotion((v) => !v)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/75 border border-white/10 hover:border-teal-400/35 flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="text-slate-200">Reduced Motion</span>
                <span
                  className={
                    reducedMotion
                      ? 'text-teal-300 font-mono'
                      : 'text-slate-400 font-mono'
                  }
                >
                  {reducedMotion ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </div>

          {/* Column 2: Prime Contacts, Connection, Microphone & Privacy */}
          <div className="space-y-6">
            {/* Prime Contacts */}
            <section className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-3.5`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  Prime Contacts
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddDialog(true)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-teal-400/15 border border-teal-400/35 text-xs font-medium text-teal-200 hover:bg-teal-400/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Contact</span>
                </button>
              </div>

              {primeContacts.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No prime contacts saved yet. Add contacts for quick voice
                  call, SMS, and WhatsApp links.
                </p>
              ) : (
                <div className="space-y-2">
                  {primeContacts.map((contact, idx) => (
                    <div
                      key={contact.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#070D14]/75 border border-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100 truncate">
                          {contact.name}
                          <span className="ml-2 text-xs font-mono text-slate-400">
                            #{idx + 1}
                          </span>
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                          {contact.number}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(contact.id)}
                        aria-label={`Delete ${contact.name}`}
                        className="w-11 h-11 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-300 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Connection, Microphone & Privacy */}
            <section className={`${MOSHI_GLASS_PANEL} rounded-3xl p-5 space-y-2.5`}>
              <h2 className="text-sm font-semibold text-slate-100 mb-1">
                Connection, Microphone &amp; Privacy
              </h2>

              <div className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D14]/65 border border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-300">Server &amp; Network</span>
                <span className="font-mono text-teal-300">
                  {!isOnline
                    ? 'Offline'
                    : hasApiKey
                      ? 'Connected'
                      : hasApiKey === false
                        ? 'API Key Missing'
                        : 'Checking'}
                </span>
              </div>

              <button
                type="button"
                onClick={onRequestMic}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/75 border border-white/10 hover:border-teal-400/35 flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="text-slate-200">Microphone Access</span>
                <span
                  className={
                    micPermission === 'granted'
                      ? 'text-teal-300 font-mono'
                      : 'text-amber-300 font-mono'
                  }
                >
                  {micPermission === 'granted'
                    ? 'Enabled'
                    : micPermission === 'denied'
                      ? 'Blocked in Browser'
                      : 'Tap to Grant'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setOverlayEnabled((v) => !v)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/75 border border-white/10 hover:border-teal-400/35 flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="text-slate-200">
                  In-App Floating Companion Preview
                </span>
                <span
                  className={
                    overlayEnabled
                      ? 'text-teal-300 font-mono'
                      : 'text-slate-400 font-mono'
                  }
                >
                  {overlayEnabled ? 'Active' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => speechSupported && setWakeWordEnabled((v) => !v)}
                disabled={!speechSupported}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/75 border border-white/10 hover:border-teal-400/35 disabled:opacity-50 flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="text-slate-200">
                  Wake Word (&ldquo;Hey Myra&rdquo;)
                </span>
                <span
                  className={
                    !speechSupported
                      ? 'text-slate-500 font-mono'
                      : wakeWordEnabled
                        ? 'text-teal-300 font-mono'
                        : 'text-slate-400 font-mono'
                  }
                >
                  {!speechSupported
                    ? 'Unsupported'
                    : wakeWordEnabled
                      ? 'Enabled'
                      : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const caller = primeContacts[0]?.name || 'Aarav';
                  onSimulateIncomingCall(caller);
                }}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14]/75 border border-white/10 hover:border-teal-400/40 flex items-center justify-between text-xs transition-colors cursor-pointer"
              >
                <span className="text-slate-200 inline-flex items-center gap-2">
                  <PhoneIncoming className="w-4 h-4 text-teal-300" />
                  <span>Test Incoming Call Announcement</span>
                </span>
                <span className="text-teal-300 font-mono">
                  {primeContacts[0]?.name || 'Aarav'}
                </span>
              </button>

              <div className="pt-2 flex items-start gap-2.5 text-[11px] text-slate-400 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                <span>
                  Audio streams only when you activate the microphone or wake
                  word. API credentials remain on the server and are never
                  stored in browser storage.
                </span>
              </div>
            </section>
          </div>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto min-w-[220px] min-h-[48px] px-6 rounded-2xl bg-teal-400 text-slate-950 text-sm font-semibold hover:bg-teal-300 transition-colors cursor-pointer active:scale-[0.99]"
        >
          Save Settings
        </button>
      </form>

      {/* Add Prime Contact Dialog */}
      {showAddDialog && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Prime Contact"
        >
          <form
            onSubmit={handleAddContact}
            className="w-full max-w-sm bg-[#0D151E] border border-teal-400/30 rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-slate-100">
                Add Prime Contact
              </h2>
              <button
                type="button"
                onClick={() => setShowAddDialog(false)}
                aria-label="Close dialog"
                className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name"
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14] border border-white/10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
            <input
              type="tel"
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder="Phone Number"
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#070D14] border border-white/10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddDialog(false)}
                className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-slate-300 hover:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-teal-400 text-slate-950 text-xs font-semibold hover:bg-teal-300 transition-colors cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
