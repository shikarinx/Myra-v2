import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WebAudioEngine } from './ai/audioEngine';
import { executeAppCommand } from './ai/commandExecutor';
import { parseCommand } from './ai/commandParser';
import { GeminiLiveBridgeClient } from './ai/geminiLiveClient';
import { AutomationView } from './components/AutomationView';
import { FloatingOrbOverlay } from './components/FloatingOrbOverlay';
import { IncomingCallBanner } from './components/IncomingCallBanner';
import { MemoryView } from './components/MemoryView';
import { MoshiChat } from './components/MoshiChat';
import { MoshiHome } from './components/MoshiHome';
import { MoshiNavigation } from './components/MoshiNavigation';
import { SettingsModal } from './components/SettingsModal';
import type {
  CharacterState,
  CharacterViewMode,
  ChatMessage,
  DeviceState,
  MoshiSettings,
  NavSection,
  OutfitId,
} from './types/moshi';
import { loadSettingsWithMeta, saveSettings } from './utils/storage';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const WAKE_PHRASES = [
  'hey myra',
  'hey mira',
  'hi myra',
  'hello myra',
  'hey moshi',
  'hi moshi',
  'hello moshi',
];

type ActivityState = 'IDLE' | 'LISTENING' | 'THINKING' | 'SPEAKING';

export function App() {
  const initialStorage = useMemo(() => loadSettingsWithMeta(), []);
  const [settings, setSettings] = useState<MoshiSettings>(initialStorage.settings);
  const [migratedFromLegacy] = useState<boolean>(initialStorage.migratedFromLegacy);

  const [activeSection, setActiveSection] = useState<NavSection>('HOME');
  const [activityState, setActivityState] = useState<ActivityState>('IDLE');
  const [isSleeping, setIsSleeping] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [amplitude, setAmplitude] = useState(0);
  const [statusText, setStatusText] = useState('Tap to talk with MOSHI');
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [textInput, setTextInput] = useState('');
  const [isSendingText, setIsSendingText] = useState(false);

  const [micPermission, setMicPermission] = useState<
    'granted' | 'denied' | 'prompt' | 'unknown'
  >('unknown');
  const [incomingCaller, setIncomingCaller] = useState<string | null>(null);

  const [deviceState, setDeviceState] = useState<DeviceState>({
    volume: 85,
    flashlightOn: false,
    wifiOn: true,
    bluetoothOn: false,
    activeApp: null,
  });

  const audioEngineRef = useRef<WebAudioEngine | null>(null);
  const liveClientRef = useRef<GeminiLiveBridgeClient | null>(null);
  const settingsRef = useRef<MoshiSettings>(settings);
  const deviceStateRef = useRef<DeviceState>(deviceState);
  const isActiveRef = useRef<boolean>(isActive);
  const inputBufferRef = useRef<string>('');
  const outputBufferRef = useRef<string>('');
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);
  const lastWakeTriggerRef = useRef<number>(0);
  const callSpeechRecRef = useRef<SpeechRecognitionInstance | null>(null);

  // Centralized Character State derived from connectivity, sleep, and live voice/AI state
  const characterState: CharacterState = useMemo(() => {
    if (!isOnline) return 'OFFLINE';
    if (activityState === 'SPEAKING') return 'SPEAKING';
    if (activityState === 'THINKING') return 'THINKING';
    if (activityState === 'LISTENING' || (isActive && !isMuted)) return 'LISTENING';
    if (isSleeping) return 'SLEEPING';
    return 'IDLE';
  }, [isOnline, activityState, isActive, isMuted, isSleeping]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    deviceStateRef.current = deviceState;
    audioEngineRef.current?.setVolume(deviceState.volume);
  }, [deviceState]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  // Monitor browser online/offline transitions
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setStatusText('Offline — network unavailable');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const appendMessage = useCallback(
    (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
      setMessages((prev) => {
        if (!msg.isUser) {
          const lastBot = [...prev].reverse().find((m) => !m.isUser);
          if (lastBot && lastBot.text === msg.text && !msg.actionUrl) {
            return prev;
          }
        }
        return [
          ...prev,
          {
            ...msg,
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            timestamp: Date.now(),
          },
        ];
      });
    },
    []
  );

  const runLocalCommand = useCallback(
    (rawText: string, sendFeedbackToLive: boolean) => {
      const parsed = parseCommand(rawText);
      if (!parsed) return false;

      const result = executeAppCommand(
        parsed,
        settingsRef.current.primeContacts,
        deviceStateRef.current
      );

      if (result.deviceStatePatch) {
        setDeviceState((prev) => ({ ...prev, ...result.deviceStatePatch }));
      }
      if (result.openSettings) {
        setActiveSection('SETTINGS');
      }

      appendMessage({
        text: result.message,
        isUser: false,
        actionUrl: result.actionUrl,
        actionLabel: result.actionLabel,
      });

      if (sendFeedbackToLive && liveClientRef.current?.isSetupComplete) {
        liveClientRef.current.sendText(result.message);
      }
      return true;
    },
    [appendMessage]
  );

  const flushTranscripts = useCallback(() => {
    const inputText = inputBufferRef.current.trim();
    const outputText = outputBufferRef.current.trim();
    inputBufferRef.current = '';
    outputBufferRef.current = '';

    if (inputText) {
      appendMessage({ text: inputText, isUser: true });
      runLocalCommand(inputText, true);
    }
    if (outputText) {
      appendMessage({ text: outputText, isUser: false });
    }
  }, [appendMessage, runLocalCommand]);

  // Check API health and mic permission on mount
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: { hasApiKey?: boolean }) => {
        const keyAvailable = Boolean(data.hasApiKey);
        setHasApiKey(keyAvailable);
        if (!keyAvailable) {
          setStatusText('Gemini API key not set in environment');
        }
      })
      .catch(() => setHasApiKey(false));

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          setMicPermission(status.state);
          status.onchange = () => setMicPermission(status.state);
        })
        .catch(() => setMicPermission('unknown'));
    }
  }, []);

  // Initialize AudioEngine & GeminiLiveBridgeClient
  useEffect(() => {
    const audioEngine = new WebAudioEngine();
    const liveClient = new GeminiLiveBridgeClient();

    audioEngine.onAudioChunk = (base64) => {
      if (isActiveRef.current) {
        liveClient.sendAudioChunk(base64);
      }
    };

    audioEngine.onAmplitudeChanged = (rms) => {
      setAmplitude(rms);
      if (rms > 0.1 && isActiveRef.current) {
        setActivityState((prev) => (prev === 'SPEAKING' ? prev : 'LISTENING'));
      }
    };

    audioEngine.onPlaybackEnded = () => {
      audioEngine.setSuppressed(false);
      setActivityState(isActiveRef.current ? 'LISTENING' : 'IDLE');
    };

    liveClient.setCallbacks({
      onSetupComplete: () => {
        setStatusText(
          isActiveRef.current ? 'Listening...' : 'Connected — Tap to speak'
        );
        setActivityState(isActiveRef.current ? 'LISTENING' : 'IDLE');
      },
      onInputTranscript: (text) => {
        inputBufferRef.current += text;
      },
      onOutputTranscript: (text) => {
        outputBufferRef.current += text;
        setActivityState('SPEAKING');
      },
      onAudioData: (base64Pcm24k) => {
        audioEngine.setSuppressed(true);
        audioEngine.queueBase64Pcm24k(base64Pcm24k);
        setActivityState('SPEAKING');
      },
      onTurnComplete: () => {
        audioEngine.setSuppressed(false);
        flushTranscripts();
        setActivityState(isActiveRef.current ? 'LISTENING' : 'IDLE');
      },
      onInterrupted: () => {
        audioEngine.clearPlaybackQueue();
        audioEngine.setSuppressed(false);
        setActivityState(isActiveRef.current ? 'LISTENING' : 'IDLE');
      },
      onError: (errMsg) => {
        setStatusText(`Error: ${errMsg}`);
        setIsActive(false);
        setActivityState('IDLE');
        audioEngine.stopCapture();
      },
      onDisconnected: () => {
        if (isActiveRef.current) {
          setStatusText('Disconnected — Tap to reconnect');
          setIsActive(false);
          setActivityState('IDLE');
          audioEngine.stopCapture();
        } else {
          setStatusText('Tap to talk with MOSHI');
        }
      },
    });

    audioEngineRef.current = audioEngine;
    liveClientRef.current = liveClient;

    return () => {
      liveClient.disconnect();
      audioEngine.destroy();
    };
  }, [flushTranscripts]);

  const connectLiveIfNeeded = useCallback(() => {
    const client = liveClientRef.current;
    if (!client) return;
    if (!client.isConnected) {
      const s = settingsRef.current;
      client.connect({
        modelOption: s.modelOption,
        voice: s.voice,
        userName: s.userName,
        personality: s.personality,
      });
    }
  }, []);

  const toggleMicSession = useCallback(async () => {
    if (!isOnline) {
      setStatusText('Offline — voice requires a network connection');
      return;
    }

    if (isSleeping) {
      setIsSleeping(false);
    }

    if (isMuted) {
      setIsMuted(false);
      audioEngineRef.current?.setMuted(false);
      setStatusText(isActive ? 'Listening...' : 'Tap to talk with MOSHI');
      return;
    }

    const nextActive = !isActive;
    setIsActive(nextActive);

    if (nextActive) {
      setActivityState('LISTENING');
      setStatusText('Connecting to MOSHI...');

      const started = await audioEngineRef.current?.startCapture();
      if (!started) {
        const errCode = audioEngineRef.current?.lastErrorCode;
        if (errCode === 'unavailable') {
          setMicPermission('unknown');
          setStatusText('No microphone detected — use text chat');
        } else if (errCode === 'busy') {
          setStatusText('Microphone busy in another app — try again or use chat');
        } else {
          setMicPermission('denied');
          setStatusText('Microphone permission denied — allow mic or use text chat');
        }
        setIsActive(false);
        setActivityState('IDLE');
        return;
      }
      setMicPermission('granted');

      if (hasApiKey === false) {
        setStatusText('Gemini API key missing — check environment secrets');
        setIsActive(false);
        setActivityState('IDLE');
        audioEngineRef.current?.stopCapture();
        return;
      }

      connectLiveIfNeeded();
      if (liveClientRef.current?.isSetupComplete) {
        setStatusText('Listening...');
      }
    } else {
      audioEngineRef.current?.stopCapture();
      setActivityState('IDLE');
      setAmplitude(0);
      setStatusText(
        liveClientRef.current?.isSetupComplete
          ? 'Connected — Tap to speak'
          : 'Tap to talk with MOSHI'
      );
    }
  }, [connectLiveIfNeeded, hasApiKey, isActive, isMuted, isOnline, isSleeping]);

  const handleInterrupt = useCallback(() => {
    audioEngineRef.current?.clearPlaybackQueue();
    audioEngineRef.current?.setSuppressed(false);
    liveClientRef.current?.interrupt();
    setActivityState(isActiveRef.current ? 'LISTENING' : 'IDLE');
    setStatusText('Interrupted');
  }, []);

  // Wake word listener (pauses when mic session is active and stops on fatal errors)
  useEffect(() => {
    if (!settings.wakeWordEnabled || isActive || !isOnline) return;
    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) return;

    let cancelled = false;
    let recognition: SpeechRecognitionInstance | null = null;
    let retryTimer: number | null = null;

    const scheduleRestart = (delayMs: number) => {
      if (cancelled || isActiveRef.current) return;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
      }
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        startWakeLoop();
      }, delayMs);
    };

    const startWakeLoop = () => {
      if (cancelled || isActiveRef.current) return;
      try {
        recognition = new SpeechRec();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-IN';
        recognition.onresult = (event) => {
          const now = Date.now();
          if (now - lastWakeTriggerRef.current < 60_000) return;
          for (let i = 0; i < event.results.length; i++) {
            const transcript =
              event.results[i][0]?.transcript?.toLowerCase().trim() ?? '';
            const matched = WAKE_PHRASES.some(
              (phrase) =>
                transcript === phrase ||
                transcript.startsWith(phrase) ||
                transcript.endsWith(phrase)
            );
            if (matched) {
              lastWakeTriggerRef.current = now;
              setIsSleeping(false);
              connectLiveIfNeeded();
              setStatusText('MOSHI is ready — Tap mic to speak');
              break;
            }
          }
        };
        let hadFatalError = false;
        recognition.onerror = (ev) => {
          const code = ev?.error ?? '';
          if (
            code === 'not-allowed' ||
            code === 'service-not-allowed' ||
            code === 'audio-capture'
          ) {
            hadFatalError = true;
            return;
          }
          scheduleRestart(5000);
        };
        recognition.onend = () => {
          if (!hadFatalError) {
            scheduleRestart(3000);
          }
        };
        recognition.start();
      } catch {
        // ignore if microphone busy
      }
    };

    startWakeLoop();
    return () => {
      cancelled = true;
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer);
        retryTimer = null;
      }
      try {
        recognition?.stop();
      } catch {
        // ignore
      }
    };
  }, [settings.wakeWordEnabled, isActive, isOnline, connectLiveIfNeeded]);

  const stopCallSpeechRec = useCallback(() => {
    try {
      callSpeechRecRef.current?.stop();
    } catch {
      // ignore
    }
    callSpeechRecRef.current = null;
  }, []);

  useEffect(() => {
    return () => stopCallSpeechRec();
  }, [stopCallSpeechRec]);

  const handleSimulateIncomingCall = useCallback(
    (callerName: string) => {
      stopCallSpeechRec();
      setIncomingCaller(callerName);
      const prompt = `Sir, ${callerName} ka call aa raha hai. Uthau ya reject karu?`;
      appendMessage({ text: prompt, isUser: false });

      if (liveClientRef.current?.isSetupComplete) {
        liveClientRef.current.sendText(prompt);
      }

      const SpeechRec = getSpeechRecognitionCtor();
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = 'hi-IN';
          rec.interimResults = false;
          rec.onresult = (ev) => {
            const spoken = ev.results[0]?.[0]?.transcript?.toLowerCase() ?? '';
            if (
              spoken.includes('uthao') ||
              spoken.includes('haan') ||
              spoken.includes('accept')
            ) {
              setIncomingCaller(null);
              stopCallSpeechRec();
              appendMessage({ text: 'Call accepted', isUser: false });
              if (liveClientRef.current?.isSetupComplete) {
                liveClientRef.current.sendText('Call utha liya hai Sir.');
              }
            } else if (
              spoken.includes('reject') ||
              spoken.includes('nahi') ||
              spoken.includes('mat')
            ) {
              setIncomingCaller(null);
              stopCallSpeechRec();
              appendMessage({ text: 'Call rejected', isUser: false });
              if (liveClientRef.current?.isSetupComplete) {
                liveClientRef.current.sendText('Call reject kar diya Sir.');
              }
            }
          };
          callSpeechRecRef.current = rec;
          rec.start();
        } catch {
          // ignore if unavailable
        }
      }
    },
    [appendMessage, stopCallSpeechRec]
  );

  const sendMessageOrCommand = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSendingText) return;

      setIsSleeping(false);
      appendMessage({ text: trimmed, isUser: true });

      const handledLocally = runLocalCommand(trimmed, false);
      if (handledLocally) {
        if (liveClientRef.current?.isSetupComplete) {
          liveClientRef.current.sendText(trimmed);
        }
        return;
      }

      if (!isOnline) {
        appendMessage({
          text: 'Offline — only local quick commands are available right now.',
          isUser: false,
        });
        return;
      }

      if (liveClientRef.current?.isSetupComplete) {
        setActivityState('THINKING');
        liveClientRef.current.sendText(trimmed);
        return;
      }

      setIsSendingText(true);
      setActivityState('THINKING');
      setStatusText('MOSHI is thinking...');

      try {
        const resp = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            userName: settingsRef.current.userName,
            personality: settingsRef.current.personality,
            history: messages.slice(-6),
          }),
        });
        const data = (await resp.json()) as { text?: string; error?: string };
        if (!resp.ok) {
          throw new Error(data.error || 'Request failed');
        }
        if (data.text) {
          appendMessage({ text: data.text, isUser: false });
        }
        setStatusText('Tap to talk with MOSHI');
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : 'Unable to reach MOSHI';
        setStatusText(`Error: ${errMsg}`);
        appendMessage({ text: `Error: ${errMsg}`, isUser: false });
      } finally {
        setIsSendingText(false);
        setActivityState(isActiveRef.current ? 'LISTENING' : 'IDLE');
      }
    },
    [appendMessage, isOnline, isSendingText, messages, runLocalCommand]
  );

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed || isSendingText) return;
    setTextInput('');
    await sendMessageOrCommand(trimmed);
  };

  const handleRunAutomationCommand = (commandText: string) => {
    setActiveSection('CHAT');
    void sendMessageOrCommand(commandText);
  };

  const handleSaveSettings = (next: MoshiSettings) => {
    setSettings(next);
    saveSettings(next);
    if (liveClientRef.current?.isConnected) {
      liveClientRef.current.disconnect();
      window.setTimeout(() => {
        liveClientRef.current?.connect({
          modelOption: next.modelOption,
          voice: next.voice,
          userName: next.userName,
          personality: next.personality,
        });
      }, 250);
    }
  };

  const handleSelectOutfit = useCallback((outfit: OutfitId) => {
    setSettings((prev) => {
      const next = { ...prev, outfit };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleSwitchCharacterView = useCallback((characterView: CharacterViewMode) => {
    setSettings((prev) => {
      const next = { ...prev, characterView };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleRequestMic = async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setMicPermission('unknown');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermission('granted');
    } catch {
      setMicPermission('denied');
    }
  };

  const handleMicPointerDown = () => {
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      handleInterrupt();
    }, 600);
  };

  const handleMicPointerUp = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (!longPressTriggeredRef.current) {
      void toggleMicSession();
    }
  };

  const handleMicPointerCancel = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    audioEngineRef.current?.setMuted(nextMuted);
    setStatusText(nextMuted ? 'Muted' : 'Listening...');
  };

  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : undefined;

  return (
    <div className="relative min-h-screen w-full bg-[#060A0F] text-[#E6F4F5] flex flex-col md:flex-row overflow-x-hidden">
      {/* Subtle ambient teal/cyan radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className={`absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full blur-3xl transition-opacity duration-500 ${
            settings.accentTone === 'cyan'
              ? 'bg-cyan-500/10'
              : settings.accentTone === 'ice'
                ? 'bg-sky-500/10'
                : 'bg-teal-500/10'
          } ${isActive ? 'opacity-100' : 'opacity-60'}`}
        />
      </div>

      {/* Navigation (Desktop Rail + Mobile Bottom Bar) */}
      <MoshiNavigation
        activeSection={activeSection}
        onSelect={(section) => setActiveSection(section)}
        unreadCount={messages.length}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 min-w-0">
        {activeSection === 'HOME' && (
          <MoshiHome
            characterState={characterState}
            amplitude={amplitude}
            statusText={statusText}
            isActive={isActive}
            isMuted={isMuted}
            isOnline={isOnline}
            hasApiKey={hasApiKey}
            micPermission={micPermission}
            isSleeping={isSleeping}
            reducedMotion={settings.reducedMotion}
            outfit={settings.outfit}
            characterView={settings.characterView}
            accentTone={settings.accentTone}
            lastMessage={lastMessage}
            onSelectOutfit={handleSelectOutfit}
            onSwitchCharacterView={handleSwitchCharacterView}
            onToggleMic={() => void toggleMicSession()}
            onToggleMute={handleToggleMute}
            onInterrupt={handleInterrupt}
            onToggleSleep={() => setIsSleeping((s) => !s)}
            onOpenChat={() => setActiveSection('CHAT')}
            onMicPointerDown={handleMicPointerDown}
            onMicPointerUp={handleMicPointerUp}
            onMicPointerCancel={handleMicPointerCancel}
          />
        )}

        {activeSection === 'CHAT' && (
          <MoshiChat
            characterState={characterState}
            amplitude={amplitude}
            statusText={statusText}
            isActive={isActive}
            isMuted={isMuted}
            isOnline={isOnline}
            messages={messages}
            textInput={textInput}
            isSendingText={isSendingText}
            deviceState={deviceState}
            onTextChange={setTextInput}
            onSendText={handleSendText}
            onToggleMute={handleToggleMute}
            onInterrupt={handleInterrupt}
            onMicPointerDown={handleMicPointerDown}
            onMicPointerUp={handleMicPointerUp}
            onMicPointerCancel={handleMicPointerCancel}
          />
        )}

        {activeSection === 'MEMORY' && (
          <MemoryView
            messages={messages}
            settings={settings}
            migratedFromLegacy={migratedFromLegacy}
            onClearSession={() => setMessages([])}
            onOpenSettings={() => setActiveSection('SETTINGS')}
          />
        )}

        {activeSection === 'AUTOMATION' && (
          <AutomationView onRunCommand={handleRunAutomationCommand} />
        )}

        {activeSection === 'SETTINGS' && (
          <SettingsModal
            settings={settings}
            micPermission={micPermission}
            speechSupported={speechSupported}
            isOnline={isOnline}
            hasApiKey={hasApiKey}
            onRequestMic={() => void handleRequestMic()}
            onSimulateIncomingCall={handleSimulateIncomingCall}
            onSave={handleSaveSettings}
          />
        )}
      </main>

      {/* Incoming Call Banner */}
      {incomingCaller && (
        <IncomingCallBanner
          callerName={incomingCaller}
          onAccept={() => {
            setIncomingCaller(null);
            stopCallSpeechRec();
            appendMessage({ text: 'Call accepted', isUser: false });
            if (liveClientRef.current?.isSetupComplete) {
              liveClientRef.current.sendText('Call utha liya hai Sir.');
            }
          }}
          onReject={() => {
            setIncomingCaller(null);
            stopCallSpeechRec();
            appendMessage({ text: 'Call rejected', isUser: false });
            if (liveClientRef.current?.isSetupComplete) {
              liveClientRef.current.sendText('Call reject kar diya Sir.');
            }
          }}
        />
      )}

      {/* In-App Floating Companion Preview */}
      {settings.overlayEnabled && (
        <FloatingOrbOverlay
          characterState={characterState}
          amplitude={amplitude}
          outfit={settings.outfit}
          characterView={settings.characterView}
          reducedMotion={settings.reducedMotion}
          onActivate={() => void toggleMicSession()}
          onClose={() => {
            const next = { ...settings, overlayEnabled: false };
            setSettings(next);
            saveSettings(next);
          }}
        />
      )}
    </div>
  );
}

export default App;
