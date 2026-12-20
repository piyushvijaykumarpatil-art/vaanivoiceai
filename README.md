# Vaani — Real-Time AI Voice Companion

> **"Just talk. Vaani listens."**

Vaani is a premium, real-time AI voice companion website engineered for natural, low-latency, back-and-forth spoken voice conversations in **English**, **Hindi (हिन्दी)**, and **Marathi (मराठी)**.

Built with **Google Gemini's Multimodal Live Real-Time API**, Vaani streams bidirectional audio with native **instant barge-in / interruption**, an animated reactive voice avatar, emotion awareness, custom AI personalities, and privacy-first memory controls.

---

## 🌟 Key Features

1. **⚡ Real-Time Bidirectional Voice Streaming**:
   - Streams 16kHz PCM audio from your microphone directly to Google Gemini Live API via a secure backend WebSocket bridge.
   - Low-latency 24kHz PCM audio playback through Web Audio API buffer queues.

2. **🛑 Natural Interruption (Barge-In)**:
   - Interrupt Vaani at any millisecond while speaking.
   - Immediate audio queue cancellation—no waiting for long sentences to finish.

3. **🗣️ Multilingual & Code-Switching**:
   - Native comprehension of **English**, **Hindi**, **Marathi**, and mixed code-switching (Hinglish / Marathi-English).
   - Seamless mid-conversation language switching (e.g., *"Marathi मध्ये बोलूया"* or *"Let's speak Hindi"*).

4. **✨ Animated Reactive AI Avatar (`LiveOrb`)**:
   - Fluid HTML5 Canvas visualizer orb with frequency-reactive orbital rings and particle fields.
   - Distinct reactive visual states: `IDLE`, `LISTENING`, `THINKING`, `SPEAKING`, `INTERRUPTED`.

5. **🎭 7 Voice Personalities & Voice Personas**:
   - Personalities: *Friendly*, *Calm*, *Funny*, *Motivational*, *Intelligent*, *Casual Friend*, *Professional*.
   - Official Gemini Live Voices: *Puck*, *Charon*, *Aoede*, *Kore*, *Fenrir*.

6. **🔒 Privacy-First Memory Manager**:
   - **No Memory**: Zero retention; conversations disappear immediately upon exit.
   - **Session Memory**: Context maintained only during the current active session.
   - **Long-Term Memory**: Stores user-approved facts and preferences with full edit/delete control.
   - *Forget This Conversation* and *Forget Everything* with 1-click safeguards.

7. **🛡️ Zero API Key Leakage Guarantee**:
   - All Google Gemini Live WebSocket sessions are authenticated and proxied server-side in Node.js.
   - Secret keys are never exposed in browser JavaScript bundles.

---

## 📋 Prerequisites

- **Node.js** v18 or higher (v20+ recommended)
- A free **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/app/apikey)

---

## ⚙️ Environment Variables

Create a `.env` file in the project root:

```env
# Google Gemini API Key for Real-Time Multimodal Live Voice API
# Get your free key at: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here

# Server Port (default 3001)
PORT=3001

# Environment mode
NODE_ENV=development
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Google Gemini API key used for Live WebSocket streaming | *(Optional for demo fallback)* |
| `PORT` | Backend server port for REST and WebSocket proxy | `3001` |
| `NODE_ENV` | Environment mode (`development` / `production`) | `development` |

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure API Key
Open `.env` and paste your Gemini API key:
```env
GEMINI_API_KEY=AIzaSy...
```

### 3. Run Development Mode
```bash
npm run dev
```

### 4. Open in Your Browser
Open your browser and navigate to:
```
http://localhost:5173
```
*(Or `http://localhost:3001` for the production server)*

---

## 🎙️ How to Talk to Vaani

1. Click **Start Talking** on the landing page or top bar.
2. When prompted, click **Allow** for microphone access.
3. Speak naturally in English, Hindi, or Marathi:
   - *"Hey Vaani, how's your day going?"*
   - *"आज मेरा mood थोड़ा खराब है."*
   - *"Marathi मध्ये बोलूया का?"*
   - *"I just got the job!"*
4. Interrupt whenever you want: simply speak over Vaani or click **Interrupt / Stop**.
5. Toggle the side **Transcript** drawer if you want live text captions.

---

## 📦 Production Build & Deployment

### Build the App
```bash
npm run build:client
```

### Start the Production Server
```bash
node server/server.js
```
The server serves the compiled React app, REST APIs, and WebSocket proxy on port `3001`.

### Cloud Deployment (Render, Railway, VPS)
1. Set the build command: `npm install && npm run build:client`
2. Set the start command: `npx tsx server/server.ts`
3. Add the `GEMINI_API_KEY` environment variable in your dashboard.

---

## 📁 Project Architecture

```
vaani-ai/
├── server/
│   ├── server.ts              # Express HTTP & WebSocket Server Proxy
│   ├── geminiLiveProxy.ts     # Google Gemini Live Bidi WebSocket Streamer
│   ├── geminiClient.ts        # Fallback chat, emotion & speech engine
│   └── prompts.ts             # Personality, language & memory system instructions
├── src/
│   ├── types/
│   │   └── index.ts           # Full TypeScript type definitions
│   ├── services/
│   │   ├── audioUtils.ts      # 16kHz PCM downsampler, 24kHz buffer player, barge-in
│   │   └── apiService.ts      # REST API communication helpers
│   ├── hooks/
│   │   ├── useLiveVoice.ts    # Web Audio stream, WebSocket bidi queue, VAD
│   │   ├── useAudioVisualizer.ts # Dynamic frequency analysis
│   │   └── useMemory.ts       # Privacy-first memory management
│   ├── components/
│   │   ├── Avatar/
│   │   │   ├── LiveOrb.tsx    # Reactive multi-ring canvas avatar
│   │   │   └── StateIndicator.tsx # Visual conversation state pill
│   │   ├── Voice/
│   │   │   ├── MicButton.tsx  # Central pulsing microphone button
│   │   │   └── VoiceWaveform.tsx # Real-time spectrum visualizer
│   │   ├── Transcript/
│   │   │   └── TranscriptDrawer.tsx # Optional real-time chat captions
│   │   ├── Navigation/
│   │   │   └── Header.tsx     # Brand logo, language/personality switchers
│   │   └── Pages/
│   │       ├── LandingPage.tsx
│   │       ├── ConversationView.tsx
│   │       ├── MemoryManager.tsx
│   │       ├── HistoryView.tsx
│   │       └── SettingsModal.tsx
│   ├── index.css              # Custom design system & animations
│   ├── App.tsx                # App state controller
│   └── main.tsx
├── package.json
└── vite.config.ts
```

---

## 📜 License

MIT License. Designed with precision for natural voice AI interactions.
