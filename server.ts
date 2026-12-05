import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  type LiveServerMessage,
  type Session,
} from '@google/genai';

try {
  process.loadEnvFile?.();
} catch {
  // .env file is optional; environment variables may be injected externally
}

const PORT = 3000;
const HOST = '0.0.0.0';

const ALLOWED_VOICES = new Set([
  'Aoede',
  'Charon',
  'Kore',
  'Fenrir',
  'Puck',
  'Leda',
  'Orus',
  'Zephyr',
]);

function getApiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY?.trim();
  return key && key.length > 0 ? key : undefined;
}

let sharedAiInstance: GoogleGenAI | null = null;
let liveAiInstance: GoogleGenAI | null = null;

function getSharedAi(): GoogleGenAI {
  if (!sharedAiInstance) {
    sharedAiInstance = new GoogleGenAI({
      apiKey: getApiKey(),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedAiInstance;
}

// Live API (BidiGenerateContent) requires v1beta
function getLiveAi(): GoogleGenAI {
  if (!liveAiInstance) {
    liveAiInstance = new GoogleGenAI({
      apiKey: getApiKey(),
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return liveAiInstance;
}

export type PersonalityMode = 'gf' | 'professional' | 'assistant';
export type ModelOption = 'native_audio' | 'flash_live' | 'pro_audio';

function buildSystemPrompt(userName: string, personality: PersonalityMode): string {
  const safeName = userName.trim() || 'Sir';
  const dateStr = new Date().toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  let personalityBlock: string;
  if (personality === 'professional') {
    personalityBlock = [
      'You are MYRA, a professional AI assistant.',
      '- Use formal English only',
      '- Be precise and efficient',
      '- No emojis',
      '- Maximum 2 sentences per response',
    ].join('\n');
  } else if (personality === 'assistant') {
    personalityBlock = [
      'You are MYRA, a friendly AI assistant.',
      '- Use friendly Hinglish or English',
      '- Be balanced and helpful',
      '- Maximum 2-3 sentences per response',
    ].join('\n');
  } else {
    personalityBlock = [
      'You are MYRA, a caring and warm AI companion.',
      '- Speak in Hinglish (Hindi + English mix) naturally',
      '- Use words like "tumhara", "haan", "acha", "bilkul"',
      '- Be warm, caring, emotionally expressive',
      '- Use expressions like "main yahan hoon", "tumne yaad kiya?"',
      '- Maximum 2-3 sentences per response',
      '- Sound natural when speaking aloud',
    ].join('\n');
  }

  return [
    `Current date/time: ${dateStr}`,
    `User's name: ${safeName}`,
    personalityBlock,
    'You are speaking ALOUD — keep responses natural and conversational.',
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(getApiKey()),
    });
  });

  app.post('/api/chat', async (req, res) => {
    if (!getApiKey()) {
      res.status(503).json({
        error: 'Gemini API key is not configured in environment secrets.',
      });
      return;
    }

    const { message, userName = 'Sir', personality = 'gf', history = [] } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    try {
      const systemInstruction = buildSystemPrompt(userName, personality);
      const recentHistory = Array.isArray(history)
        ? history.slice(-8).map((item: { text?: string; isUser?: boolean }) => ({
            role: item.isUser ? 'user' : 'model',
            parts: [{ text: String(item.text ?? '') }],
          }))
        : [];

      const response = await getSharedAi().models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          ...recentHistory,
          { role: 'user', parts: [{ text: message.trim() }] },
        ],
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ text: (response.text ?? '').trim() });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate response';
      console.error('[MYRA /api/chat] Error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Session | null = null;
    let isClosing = false;
    let isSpeaking = false;
    const bufferedAudio: string[] = [];

    const sendJson = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const closeSession = () => {
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
      bufferedAudio.length = 0;
      isSpeaking = false;
    };

    clientWs.on('message', async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          config?: {
            modelOption?: ModelOption;
            voice?: string;
            userName?: string;
            personality?: PersonalityMode;
          };
        };

        if (msg.type === 'connect') {
          if (!getApiKey()) {
            sendJson({
              type: 'error',
              message: 'Gemini API key is not configured in environment secrets.',
            });
            return;
          }

          closeSession();

          const modelOption: ModelOption = msg.config?.modelOption ?? 'native_audio';
          const requestedVoice = msg.config?.voice ?? 'Aoede';
          const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Aoede';
          const userName = msg.config?.userName ?? 'Sir';
          const personality: PersonalityMode = msg.config?.personality ?? 'gf';
          const systemInstruction = buildSystemPrompt(userName, personality);

          const thinkingLevel =
            modelOption === 'flash_live'
              ? ThinkingLevel.MINIMAL
              : modelOption === 'pro_audio'
                ? ThinkingLevel.LOW
                : undefined;

          try {
            const session = await getLiveAi().live.connect({
              model: 'gemini-4-live',
              config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName },
                  },
                },
                systemInstruction,
                outputAudioTranscription: {},
                inputAudioTranscription: {},
                ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
              },
              callbacks: {
                onmessage: (message: LiveServerMessage) => {
                  if (isClosing) return;

                  const content = message.serverContent;
                  if (content?.modelTurn?.parts) {
                    for (const part of content.modelTurn.parts) {
                      if (part.inlineData?.data) {
                        isSpeaking = true;
                        sendJson({ type: 'audio', data: part.inlineData.data });
                      }
                    }
                  }

                  if (content?.outputTranscription?.text) {
                    sendJson({
                      type: 'outputTranscript',
                      text: content.outputTranscription.text,
                    });
                  }

                  if (content?.inputTranscription?.text) {
                    sendJson({
                      type: 'inputTranscript',
                      text: content.inputTranscription.text,
                    });
                  }

                  if (content?.interrupted) {
                    isSpeaking = false;
                    sendJson({ type: 'interrupted' });
                  }

                  if (content?.turnComplete) {
                    isSpeaking = false;
                    sendJson({ type: 'turnComplete' });
                  }
                },
                onerror: (err: ErrorEvent) => {
                  const errMsg = err?.message || 'Gemini Live connection error';
                  console.error('[MYRA Live] Error:', errMsg);
                  sendJson({ type: 'error', message: errMsg });
                },
                onclose: (event: CloseEvent) => {
                  liveSession = null;
                  isSpeaking = false;
                  if (!isClosing) {
                    sendJson({
                      type: 'closed',
                      code: event?.code ?? 1000,
                      reason: event?.reason || 'Session closed',
                    });
                  }
                },
              },
            });

            if (isClosing) {
              session.close();
              return;
            }

            liveSession = session;
            sendJson({ type: 'setupComplete' });

            // Flush any audio buffered while setup was completing
            for (const chunk of bufferedAudio) {
              session.sendRealtimeInput({
                audio: { data: chunk, mimeType: 'audio/pcm;rate=16000' },
              });
            }
            bufferedAudio.length = 0;
          } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : 'Failed to connect to Gemini Live';
            console.error('[MYRA Live] Connect failed:', errMsg);
            sendJson({ type: 'error', message: errMsg });
          }
          return;
        }

        if (msg.type === 'audio' && typeof msg.data === 'string') {
          if (!liveSession) {
            bufferedAudio.push(msg.data);
            if (bufferedAudio.length > 50) bufferedAudio.shift();
            return;
          }
          if (isSpeaking) return;
          try {
            liveSession.sendRealtimeInput({
              audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
            });
          } catch (err: unknown) {
            console.error('[MYRA Live] Audio send error:', err);
          }
          return;
        }

        if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
          if (!liveSession) return;
          try {
            liveSession.sendClientContent({
              turns: [{ role: 'user', parts: [{ text: msg.text.trim() }] }],
              turnComplete: true,
            });
          } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : 'Failed to send text';
            console.error('[MYRA Live] Text send error:', errMsg);
            sendJson({ type: 'error', message: errMsg });
          }
          return;
        }

        if (msg.type === 'interrupt') {
          isSpeaking = false;
          if (liveSession) {
            try {
              liveSession.sendClientContent({
                turnComplete: true,
              });
            } catch (err: unknown) {
              console.error('[MYRA Live] Interrupt error:', err);
            }
          }
          sendJson({ type: 'interrupted' });
          return;
        }

        if (msg.type === 'disconnect') {
          closeSession();
          sendJson({ type: 'closed', code: 1000, reason: 'Disconnected by user' });
        }
      } catch (err: unknown) {
        console.error('[MYRA WS] Message parse error:', err);
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      closeSession();
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, HOST, () => {
    console.log(`MYRA server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MYRA server:', err);
  process.exit(1);
});
