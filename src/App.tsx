import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Settings, Square } from 'lucide-react';
import { WebAudioEngine } from './ai/audioEngine';
import { executeAppCommand } from './ai/commandExecutor';
import { parseCommand } from './ai/commandParser';
import { GeminiLiveBridgeClient } from './ai/geminiLiveClient';
import { ChatFeed } from './components/ChatFeed';
import { FloatingOrbOverlay } from './components/FloatingOrbOverlay';
import { IncomingCallBanner } from './components/IncomingCallBanner';
import { OrbCanvas } from './components/OrbCanvas';
import { SettingsModal } from './components/SettingsModal';
import { WaveformCanvas } from './components/WaveformCanvas';
import type { ChatMessage, DeviceState, MyraSettings, OrbState } from './types/myra';
import { loadSettings, saveSettings } from './utils/storage';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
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

const WAKE_PHRASES = ['hey myra', 'hey mira', 'hi myra', 'hello myra', 'hey maira'];

export function App() {
  const [settings, setSettings] = useState<MyraSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [orbState, setOrbState] = useState<OrbState>('IDLE');
  const [amplitude, setAmplitude] = useState(0);
  const [statusText, setStatusText] = useState('Tap karke bolo');
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [textInput, setTextInput] = useState('');
  const [isSendingText, setIsSendingText] = useState(false);

  const [batteryPct, setBatteryPct] = useState<string>('--%');
  const [ramText, setRamText] = useState<string>('--');
  const [clockText, setClockText] = useState<string>('--:--');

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
  const settingsRef = useRef<MyraSettings>(settings);
  const deviceStateRef = useRef<DeviceState>(deviceState);
  const isActiveRef = useRef<boolean>(isActive);
  const inputBufferRef = useRef<string>('');
  const outputBufferRef = useRef<string>('');
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);
  const lastWakeTriggerRef = useRef<number>(0);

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

  const appendMessage = useCallback(
    (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
      setMessages((prev) => {
        if (!msg.isUser) {
          const lastMyra = [...prev].reverse().find((m) => !m.isUser);
          if (lastMyra && lastMyra.text === msg.text && !msg.actionUrl) {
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
        setSettingsOpen(true);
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

  // Check API health & system info (Battery, RAM, Clock)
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

    const updateTimeAndMem = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setClockText(`${hh}:${mm}`);

      const nav = navigator as unknown as { deviceMemory?: number };
      if (typeof nav.deviceMemory === 'number') {
        setRamText(`${nav.deviceMemory}GB`);
      } else {
        setRamText('WEB');
      }
    };

    updateTimeAndMem();
    const timer = window.setInterval(updateTimeAndMem, 15000);

    const navBat = navigator as unknown as {
      getBattery?: () => Promise<{
        level: number;
        addEventListener: (ev: string, fn: () => void) => void;
      }>;
    };
    if (navBat.getBattery) {
      navBat
        .getBattery()
        .then((battery) => {
          const updateBat = () =>
            setBatteryPct(`${Math.round(battery.level * 100)}%`);
          updateBat();
          battery.addEventListener('levelchange', updateBat);
        })
        .catch(() => setBatteryPct('--%'));
    }

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((status) => {
          setMicPermission(status.state);
          status.onchange = () => setMicPermission(status.state);
        })
        .catch(() => setMicPermission('unknown'));
    }

    return () => window.clearInterval(timer);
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
        setOrbState((prev) => (prev === 'SPEAKING' ? prev : 'LISTENING'));
      }
    };

    audioEngine.onPlaybackEnded = () => {
      audioEngine.setSuppressed(false);
      setOrbState(isActiveRef.current ? 'ACTIVE' : 'IDLE');
    };

    liveClient.setCallbacks({
      onSetupComplete: () => {
        setStatusText(
          isActiveRef.current ? 'Listening...' : 'Connected — Tap to speak'
        );
        setOrbState(isActiveRef.current ? 'ACTIVE' : 'IDLE');
      },
      onInputTranscript: (text) => {
        inputBufferRef.current += text;
      },
      onOutputTranscript: (text) => {
        outputBufferRef.current += text;
        setOrbState('SPEAKING');
      },
      onAudioData: (base64Pcm24k) => {
        audioEngine.setSuppressed(true);
        audioEngine.queueBase64Pcm24k(base64Pcm24k);
        setOrbState('SPEAKING');
      },
      onTurnComplete: () => {
        audioEngine.setSuppressed(false);
        flushTranscripts();
        if (!isActiveRef.current) {
          setOrbState('IDLE');
        }
      },
      onInterrupted: () => {
        audioEngine.clearPlaybackQueue();
        audioEngine.setSuppressed(false);
        setOrbState(isActiveRef.current ? 'ACTIVE' : 'IDLE');
      },
      onError: (errMsg) => {
        setStatusText(`Error: ${errMsg}`);
        setIsActive(false);
        setOrbState('IDLE');
        audioEngine.stopCapture();
      },
      onDisconnected: () => {
        if (isActiveRef.current) {
          setStatusText('Disconnected — Tap to reconnect');
          setIsActive(false);
          setOrbState('IDLE');
          audioEngine.stopCapture();
        } else {
          setStatusText('Tap karke bolo');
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
    if (isMuted) {
      setIsMuted(false);
      audioEngineRef.current?.setMuted(false);
      setStatusText(isActive ? 'Listening...' : 'Tap karke bolo');
      return;
    }

    const nextActive = !isActive;
    setIsActive(nextActive);

    if (nextActive) {
      setOrbState('ACTIVE');
      setStatusText('Connecting to MYRA...');

      const started = await audioEngineRef.current?.startCapture();
      if (!started) {
        setMicPermission('denied');
        setStatusText('Microphone permission denied — use text input below');
        setIsActive(false);
        setOrbState('IDLE');
        return;
      }
      setMicPermission('granted');

      if (hasApiKey === false) {
        setStatusText('Gemini API key missing — check environment secrets');
        setIsActive(false);
        setOrbState('IDLE');
        audioEngineRef.current?.stopCapture();
        return;
      }

      connectLiveIfNeeded();
      if (liveClientRef.current?.isSetupComplete) {
        setStatusText('Listening...');
      }
    } else {
      audioEngineRef.current?.stopCapture();
      setOrbState('IDLE');
      setAmplitude(0);
      setStatusText(
        liveClientRef.current?.isSetupComplete
          ? 'Connected — Tap to speak'
          : 'Tap karke bolo'
      );
    }
  }, [connectLiveIfNeeded, hasApiKey, isActive, isMuted]);

  const handleInterrupt = useCallback(() => {
    audioEngineRef.current?.clearPlaybackQueue();
    audioEngineRef.current?.setSuppressed(false);
    liveClientRef.current?.interrupt();
    setOrbState(isActiveRef.current ? 'ACTIVE' : 'IDLE');
    setStatusText('Interrupted');
  }, []);

  // Wake word listener (WakeWordService.kt port via Web Speech API)
  useEffect(() => {
    if (!settings.wakeWordEnabled) return;
    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) return;

    let cancelled = false;
    let recognition: SpeechRecognitionInstance | null = null;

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
            const transcript = event.results[i][0]?.transcript?.toLowerCase().trim() ?? '';
            const matched = WAKE_PHRASES.some(
              (phrase) =>
                transcript === phrase ||
                transcript.startsWith(phrase) ||
                transcript.endsWith(phrase)
            );
            if (matched) {
              lastWakeTriggerRef.current = now;
              connectLiveIfNeeded();
              setStatusText('Hey! MYRA is ready — Tap mic to speak');
              break;
            }
          }
        };
        recognition.onerror = () => {
          if (!cancelled) {
            window.setTimeout(startWakeLoop, 2500);
          }
        };
        recognition.onend = () => {
          if (!cancelled) {
            window.setTimeout(startWakeLoop, 2000);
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
      try {
        recognition?.stop();
      } catch {
        // ignore
      }
    };
  }, [settings.wakeWordEnabled, connectLiveIfNeeded]);

  // Incoming Call announcement (MainActivity.announceCall)
  const handleSimulateIncomingCall = useCallback(
    (callerName: string) => {
      setIncomingCaller(callerName);
      const prompt = `Sir, ${callerName} ka call aa raha hai. Uthau ya reject karu?`;
      appendMessage({ text: prompt, isUser: false });

      if (liveClientRef.current?.isSetupComplete) {
        liveClientRef.current.sendText(prompt);
      }

      // Optional voice accept/reject via Web Speech API
      const SpeechRec = getSpeechRecognitionCtor();
      if (SpeechRec) {
        try {
          const rec = new SpeechRec();
          rec.lang = 'hi-IN';
          rec.interimResults = false;
          rec.onresult = (ev) => {
            const spoken =
              ev.results[0]?.[0]?.transcript?.toLowerCase() ?? '';
            if (
              spoken.includes('uthao') ||
              spoken.includes('haan') ||
              spoken.includes('accept')
            ) {
              setIncomingCaller(null);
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
              appendMessage({ text: 'Call rejected', isUser: false });
              if (liveClientRef.current?.isSetupComplete) {
                liveClientRef.current.sendText('Call reject kar diya Sir.');
              }
            }
          };
          rec.start();
        } catch {
          // ignore if unavailable
        }
      }
    },
    [appendMessage]
  );

  // Text command / chat submission (also handles Live text or /api/chat fallback)
  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed || isSendingText) return;

    setTextInput('');
    appendMessage({ text: trimmed, isUser: true });

    const handledLocally = runLocalCommand(trimmed, false);
    if (handledLocally) {
      if (liveClientRef.current?.isSetupComplete) {
        liveClientRef.current.sendText(trimmed);
      }
      return;
    }

    if (liveClientRef.current?.isSetupComplete) {
      setOrbState('THINKING');
      liveClientRef.current.sendText(trimmed);
      return;
    }

    // Fallback to server-side Gemini text endpoint (gemini-4-hydrogen)
    setIsSendingText(true);
    setOrbState('THINKING');
    setStatusText('MYRA is thinking...');

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          userName: settings.userName,
          personality: settings.personality,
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
      setStatusText('Tap karke bolo');
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach MYRA';
      setStatusText(`Error: ${errMsg}`);
      appendMessage({ text: `Error: ${errMsg}`, isUser: false });
    } finally {
      setIsSendingText(false);
      setOrbState(isActive ? 'ACTIVE' : 'IDLE');
    }
  };

  const handleSaveSettings = (next: MyraSettings) => {
    setSettings(next);
    saveSettings(next);
    setSettingsOpen(false);
    // Reconnect Live session if currently connected so new voice/personality applies immediately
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

  const handleRequestMic = async () => {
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

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  return (
    <div className="relative min-h-screen w-full bg-[#050505] text-[#EEEEEE] flex flex-col justify-between overflow-hidden">
      {/* Ambient red overlay when active (activity_main.xml redOverlay) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 bg-[#FF1744] transition-opacity ${
          isActive ? 'opacity-[0.08] duration-300' : 'opacity-0 duration-500'
        }`}
      />

      {/* Top Bar */}
      <header className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-4">
        {/* Left: Battery & RAM */}
        <div className="flex-1 min-w-0 font-mono text-[11px] leading-snug tabular-nums">
          <div className="text-[#FF1744]">BATT: {batteryPct}</div>
          <div className="text-[#555555]">RAM: {ramText}</div>
        </div>

        {/* Center: MYRA Wordmark */}
        <div className="flex flex-col items-center shrink-0">
          <span className="text-[22px] font-extrabold tracking-[0.3em] text-[#FF1744] leading-tight">
            MYRA
          </span>
          <span className="text-[10px] font-mono tracking-[0.2em] text-[#555555]">
            AI COMPANION
          </span>
        </div>

        {/* Right: Clock & Settings */}
        <div className="flex-1 min-w-0 flex items-center justify-end gap-2 sm:gap-3">
          <span className="text-[11px] font-mono text-[#FF1744] tabular-nums">
            {clockText}
          </span>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            className="w-11 h-11 rounded-full flex items-center justify-center text-[#FF1744] hover:bg-[#111111] transition-colors cursor-pointer shrink-0"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center Orb & Waveform */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-2">
        <OrbCanvas
          state={orbState}
          size={240}
          amplitude={amplitude}
          onClick={() => void toggleMicSession()}
          className="mb-3"
        />

        <div className="mb-2">
          <WaveformCanvas
            amplitude={amplitude}
            active={isActive || orbState === 'SPEAKING'}
            width={200}
            height={40}
          />
        </div>

        <p className="text-sm text-[#777777] text-center max-w-md px-4">
          {statusText}
        </p>

        {/* Subtle device state readout only when non-default command toggled */}
        {(deviceState.flashlightOn ||
          !deviceState.wifiOn ||
          deviceState.bluetoothOn ||
          deviceState.activeApp) && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono text-[#666666]">
            {deviceState.activeApp && <span>App: {deviceState.activeApp}</span>}
            {deviceState.flashlightOn && <span>Torch: ON</span>}
            {!deviceState.wifiOn && <span>WiFi: OFF</span>}
            {deviceState.bluetoothOn && <span>Bluetooth: ON</span>}
          </div>
        )}
      </main>

      {/* Bottom Chat & Mic Controls */}
      <section className="relative z-10 w-full max-w-2xl mx-auto px-4 pb-5 pt-1 flex flex-col items-center">
        <ChatFeed messages={messages} />

        {/* Command / Chat input bar */}
        <form
          onSubmit={handleSendText}
          className="w-full flex items-center gap-2 mt-2 mb-4"
        >
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Type a message or command (e.g. open YouTube, call close friend)..."
            className="flex-1 h-11 px-4 rounded-xl bg-[#111111] border border-[#333333] text-[13px] text-[#EEEEEE] placeholder:text-[#555555] focus:outline-none focus:border-[#FF1744]"
          />
          <button
            type="submit"
            disabled={!textInput.trim() || isSendingText}
            aria-label="Send message"
            className="w-11 h-11 rounded-xl bg-[#111111] border border-[#333333] text-[#FF1744] hover:border-[#FF1744] disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {/* Mic + Mute / Stop buttons */}
        <div className="flex items-center justify-center gap-5">
          {isActive && (
            <button
              type="button"
              onClick={() => {
                const nextMuted = !isMuted;
                setIsMuted(nextMuted);
                audioEngineRef.current?.setMuted(nextMuted);
                setStatusText(nextMuted ? 'Muted' : 'Listening...');
              }}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isMuted
                  ? 'bg-[#330000] border-[#FF1744] text-[#FF1744]'
                  : 'bg-[#111111] border-[#333333] text-[#AAAAAA] hover:text-[#EEEEEE]'
              }`}
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onPointerDown={handleMicPointerDown}
            onPointerUp={handleMicPointerUp}
            onPointerCancel={handleMicPointerCancel}
            onContextMenu={(e) => {
              e.preventDefault();
              handleInterrupt();
            }}
            aria-label={isActive ? 'Stop listening' : 'Tap to speak'}
            className={`w-[72px] h-[72px] rounded-full bg-[#111111] border-2 border-[#FF1744] flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
              isActive
                ? 'shadow-[0_0_24px_rgba(255,23,68,0.45)] text-[#FF1744]'
                : 'text-[#FF1744] hover:shadow-[0_0_16px_rgba(255,23,68,0.28)]'
            }`}
          >
            {isActive ? (
              <Mic className="w-7 h-7" />
            ) : (
              <Mic className="w-7 h-7 opacity-90" />
            )}
          </button>

          {isActive && (
            <button
              type="button"
              onClick={handleInterrupt}
              aria-label="Interrupt MYRA"
              className="w-11 h-11 rounded-full bg-[#111111] border border-[#333333] text-[#AAAAAA] hover:text-[#FF1744] hover:border-[#FF1744] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          )}
        </div>

        <p className="text-[11px] text-[#444444] mt-2">
          Long press to stop
        </p>
      </section>

      {/* Incoming Call Announcement Banner */}
      {incomingCaller && (
        <IncomingCallBanner
          callerName={incomingCaller}
          onAccept={() => {
            setIncomingCaller(null);
            appendMessage({ text: 'Call accepted', isUser: false });
            if (liveClientRef.current?.isSetupComplete) {
              liveClientRef.current.sendText('Call utha liya hai Sir.');
            }
          }}
          onReject={() => {
            setIncomingCaller(null);
            appendMessage({ text: 'Call rejected', isUser: false });
            if (liveClientRef.current?.isSetupComplete) {
              liveClientRef.current.sendText('Call reject kar diya Sir.');
            }
          }}
        />
      )}

      {/* Floating Draggable Orb Overlay (MyraOverlayService) */}
      {settings.overlayEnabled && (
        <FloatingOrbOverlay
          orbState={orbState}
          amplitude={amplitude}
          onActivate={() => void toggleMicSession()}
          onClose={() => {
            const next = { ...settings, overlayEnabled: false };
            setSettings(next);
            saveSettings(next);
          }}
        />
      )}

      {/* Settings Screen (SettingsActivity) */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          micPermission={micPermission}
          speechSupported={speechSupported}
          onRequestMic={() => void handleRequestMic()}
          onSimulateIncomingCall={handleSimulateIncomingCall}
          onSave={handleSaveSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
