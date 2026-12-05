# MYRA — AI Voice Assistant (Web Edition)

MYRA is an AI Voice Assistant rewritten from the original Android Kotlin application into a full-stack React + TypeScript + Express web application powered by the Google Gemini Live API (`@google/genai`).

## Features

- **Real-time Voice AI** — Bidirectional audio streaming via WebSocket bridge to Gemini Live (`gemini-4-live`)
- **Multiple Voices** — 8 voice options (`Aoede`, `Charon`, `Kore`, `Fenrir`, `Puck`, `Leda`, `Orus`, `Zephyr`)
- **Personality Modes** — GF Mode (Hinglish), Professional Mode, Assistant Mode
- **Voice & Text Commands** — Open/close apps, resolve contacts for call/SMS/WhatsApp links, adjust audio volume, and toggle simulated device controls
- **Prime Contacts** — Manage favorite contacts for quick voice/text commands (`"call close friend"`, `"sms my love"`)
- **Incoming Call Announcement** — Simulated incoming call alerts with voice (`"uthao"`, `"accept"`, `"reject"`, `"nahi"`) or button actions
- **Floating Orb Overlay** — Draggable 160x160 floating orb widget
- **Wake Word Detection** — Optional `"Hey Myra"` listener via the browser Web Speech API (where supported)

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, HTML5 Canvas (`OrbCanvas`, `WaveformCanvas`), Web Audio API (16kHz PCM capture / 24kHz PCM playback)
- **Backend:** Node.js, Express, `ws` WebSocket bridge, `@google/genai`

## Development

1. Ensure `GEMINI_API_KEY` is configured in the environment.
2. Install dependencies: `npm install`
3. Start dev server on port 3000: `npm run dev`
4. Type-check & build: `npm run lint && npm run build`
