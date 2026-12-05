import React, { useState } from 'react';
import { ArrowLeft, PhoneIncoming, Plus, Trash2, X } from 'lucide-react';
import {
  MODEL_OPTIONS,
  VOICE_OPTIONS,
  type ModelOption,
  type MyraSettings,
  type PersonalityMode,
  type PrimeContact,
  type VoiceName,
} from '../types/myra';

interface SettingsModalProps {
  settings: MyraSettings;
  micPermission: 'granted' | 'denied' | 'prompt' | 'unknown';
  speechSupported: boolean;
  onRequestMic: () => void;
  onSimulateIncomingCall: (callerName: string) => void;
  onSave: (next: MyraSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  micPermission,
  speechSupported,
  onRequestMic,
  onSimulateIncomingCall,
  onSave,
  onClose,
}) => {
  const [userName, setUserName] = useState(settings.userName);
  const [modelOption, setModelOption] = useState<ModelOption>(settings.modelOption);
  const [voice, setVoice] = useState<VoiceName>(settings.voice);
  const [personality, setPersonality] = useState<PersonalityMode>(settings.personality);
  const [primeContacts, setPrimeContacts] = useState<PrimeContact[]>(settings.primeContacts);
  const [wakeWordEnabled, setWakeWordEnabled] = useState(settings.wakeWordEnabled);
  const [overlayEnabled, setOverlayEnabled] = useState(settings.overlayEnabled);

  // Add Prime Contact sub-dialog (dialog_add_prime_contact.xml)
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNumber, setNewNumber] = useState('');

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
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#050505] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="MYRA Settings"
    >
      <div className="max-w-xl mx-auto px-5 py-6 pb-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#FF1744] hover:bg-[#111111] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[20px] font-extrabold tracking-[0.3em] text-[#FF1744]">
            SETTINGS
          </h1>
          <div className="w-11 h-11" aria-hidden="true" />
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          {/* Your Name */}
          <div>
            <label
              htmlFor="myra-user-name"
              className="block text-[13px] text-[#EEEEEE] mb-1.5"
            >
              Your Name
            </label>
            <input
              id="myra-user-name"
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="How MYRA addresses you"
              className="w-full h-12 px-3.5 rounded-xl bg-[#111111] border border-[#333333] text-[13px] text-[#EEEEEE] placeholder:text-[#555555] focus:outline-none focus:border-[#FF1744]"
            />
          </div>

          {/* AI Model */}
          <div>
            <label
              htmlFor="myra-model"
              className="block text-[13px] text-[#EEEEEE] mb-1.5"
            >
              AI Model
            </label>
            <select
              id="myra-model"
              value={modelOption}
              onChange={(e) => setModelOption(e.target.value as ModelOption)}
              className="w-full h-12 px-3.5 rounded-xl bg-[#111111] border border-[#333333] text-[13px] text-[#EEEEEE] focus:outline-none focus:border-[#FF1744]"
            >
              {MODEL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#111111]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Voice */}
          <div>
            <label
              htmlFor="myra-voice"
              className="block text-[13px] text-[#EEEEEE] mb-1.5"
            >
              Voice
            </label>
            <select
              id="myra-voice"
              value={voice}
              onChange={(e) => setVoice(e.target.value as VoiceName)}
              className="w-full h-12 px-3.5 rounded-xl bg-[#111111] border border-[#333333] text-[13px] text-[#EEEEEE] focus:outline-none focus:border-[#FF1744]"
            >
              {VOICE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#111111]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Personality */}
          <div>
            <span className="block text-[13px] text-[#EEEEEE] mb-2">Personality</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'gf', label: 'GF Mode' },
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
                    className={`h-11 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#330000] border-[#FF1744] text-[#EEEEEE]'
                        : 'bg-[#111111] border-[#333333] text-[#AAAAAA] hover:border-[#555555]'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prime Contacts */}
          <div>
            <span className="block text-[13px] text-[#EEEEEE] mb-2">
              Prime Contacts
            </span>
            {primeContacts.length > 0 && (
              <div className="space-y-2 mb-3">
                {primeContacts.map((contact, idx) => (
                  <div
                    key={contact.id}
                    className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-[#1A0000] border border-[#FF1744]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#EEEEEE] truncate">
                        {contact.name}
                        <span className="ml-2 text-[11px] font-mono font-normal text-[#888888]">
                          #{idx + 1}
                        </span>
                      </p>
                      <p className="text-xs text-[#AAAAAA] tabular-nums mt-0.5">
                        {contact.number}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteContact(contact.id)}
                      aria-label={`Delete ${contact.name}`}
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-[#AAAAAA] hover:text-[#FF1744] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowAddDialog(true)}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#1A0000] border border-[#FF1744] text-xs font-medium text-[#FF1744] hover:bg-[#330000] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ADD PRIME CONTACT</span>
            </button>
          </div>

          {/* System & Assistant Services */}
          <div className="space-y-2.5 pt-1">
            <span className="block text-[13px] text-[#EEEEEE]">
              Services &amp; Permissions
            </span>

            {/* Microphone Permission (Browser equivalent of Accessibility / Audio status) */}
            <button
              type="button"
              onClick={onRequestMic}
              className="w-full h-12 px-3.5 rounded-xl bg-[#111111] border border-[#333333] hover:border-[#555555] flex items-center justify-between text-[13px] transition-colors cursor-pointer"
            >
              <span className="text-[#EEEEEE]">Microphone Access</span>
              <span
                className={
                  micPermission === 'granted'
                    ? 'text-[#00E676] font-mono text-xs'
                    : 'text-[#FF1744] font-mono text-xs'
                }
              >
                {micPermission === 'granted'
                  ? 'Enabled'
                  : micPermission === 'denied'
                    ? 'Blocked — Enable in Browser'
                    : 'Tap to Grant'}
              </span>
            </button>

            {/* Floating Orb Overlay toggle (MyraOverlayService) */}
            <button
              type="button"
              onClick={() => setOverlayEnabled((v) => !v)}
              className="w-full h-12 px-3.5 rounded-xl bg-[#111111] border border-[#333333] hover:border-[#555555] flex items-center justify-between text-[13px] transition-colors cursor-pointer"
            >
              <span className="text-[#EEEEEE]">Floating Orb Overlay</span>
              <span
                className={
                  overlayEnabled
                    ? 'text-[#00E676] font-mono text-xs'
                    : 'text-[#888888] font-mono text-xs'
                }
              >
                {overlayEnabled ? 'Active' : 'Off'}
              </span>
            </button>

            {/* Wake Word toggle (WakeWordService) */}
            <button
              type="button"
              onClick={() => speechSupported && setWakeWordEnabled((v) => !v)}
              disabled={!speechSupported}
              className="w-full h-12 px-3.5 rounded-xl bg-[#111111] border border-[#333333] hover:border-[#555555] disabled:opacity-50 flex items-center justify-between text-[13px] transition-colors cursor-pointer"
            >
              <span className="text-[#EEEEEE]">Wake Word (&ldquo;Hey Myra&rdquo;)</span>
              <span
                className={
                  !speechSupported
                    ? 'text-[#555555] font-mono text-xs'
                    : wakeWordEnabled
                      ? 'text-[#00E676] font-mono text-xs'
                      : 'text-[#888888] font-mono text-xs'
                }
              >
                {!speechSupported ? 'Browser Unsupported' : wakeWordEnabled ? 'Listening' : 'Off'}
              </span>
            </button>

            {/* Incoming Call Announcement Test (CallMonitorService) */}
            <button
              type="button"
              onClick={() => {
                const caller = primeContacts[0]?.name || 'Aarav';
                onSimulateIncomingCall(caller);
                onClose();
              }}
              className="w-full h-12 px-3.5 rounded-xl bg-[#111111] border border-[#333333] hover:border-[#FF1744] flex items-center justify-between text-[13px] transition-colors cursor-pointer"
            >
              <span className="text-[#EEEEEE] inline-flex items-center gap-2">
                <PhoneIncoming className="w-4 h-4 text-[#FF1744]" />
                <span>Test Incoming Call Announcement</span>
              </span>
              <span className="text-[#FF1744] font-mono text-xs">
                {primeContacts[0]?.name || 'Aarav'}
              </span>
            </button>
          </div>

          {/* Save Button */}
          <button
            type="submit"
            className="w-full h-[52px] mt-4 rounded-xl text-sm font-bold tracking-[0.2em] text-white cursor-pointer transition-opacity hover:opacity-95 active:scale-[0.99]"
            style={{
              background: 'linear-gradient(90deg, #FF1744 0%, #D500F9 100%)',
            }}
          >
            SAVE SETTINGS
          </button>
        </form>
      </div>

      {/* Add Prime Contact Sub-Dialog (dialog_add_prime_contact.xml) */}
      {showAddDialog && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Prime Contact Add Karo"
        >
          <form
            onSubmit={handleAddContact}
            className="w-full max-w-sm bg-[#111111] border border-[#333333] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-[#FF1744]">
                Add Prime Contact
              </h2>
              <button
                type="button"
                onClick={() => setShowAddDialog(false)}
                aria-label="Close dialog"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#888888] hover:text-[#EEEEEE] cursor-pointer"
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
              className="w-full h-12 px-3.5 rounded-xl bg-[#050505] border border-[#333333] text-[13px] text-[#EEEEEE] placeholder:text-[#555555] focus:outline-none focus:border-[#FF1744]"
            />
            <input
              type="tel"
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder="Phone Number"
              required
              className="w-full h-12 px-3.5 rounded-xl bg-[#050505] border border-[#333333] text-[13px] text-[#EEEEEE] placeholder:text-[#555555] focus:outline-none focus:border-[#FF1744]"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddDialog(false)}
                className="h-10 px-4 rounded-xl text-xs font-medium text-[#AAAAAA] hover:text-[#EEEEEE] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-xl bg-[#FF1744] text-xs font-semibold text-white hover:bg-[#D500F9] transition-colors cursor-pointer"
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
