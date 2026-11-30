# SwaraSetu

**Voice-first assistive communication and speech rehabilitation for India.**  
Built by **Team Aparajitha**.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Docker Ready](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](docker-compose.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](package.json)
[![Zero API Keys](https://img.shields.io/badge/API%20Keys-Not%20Required-10B981)](#quick-start)

---

## What is SwaraSetu?

SwaraSetu (*Voice Bridge*) helps Indian stroke survivors, elderly individuals, and neurological rehab patients living with dysarthria or apraxia of speech communicate clearly in daily life at home, in hospitals, and in rehab centers.

Instead of forcing users with low hand mobility to type, SwaraSetu listens patiently, reconstructs fragmented or code-switched speech, confirms uncertain or medical statements before speaking, and reads the message aloud in natural regional speech.

---

## Quick Start

No `.env` file or secret API keys are required. Start the entire app with one command:

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

### Local Development (without Docker)

```bash
npm install
npm run dev
```

---

## Core Capabilities

| Area | What It Does |
| :--- | :--- |
| **Languages** | Modular support for **Telugu (`te-IN`)**, **Hindi (`hi-IN`)**, **Tamil (`ta-IN`)**, and **English (`en-IN`)**, including mixed-language code-switching (e.g. `"Naaku water kavali."`). |
| **Voice Flow** | Spoken onboarding & consent, 3-phrase pace calibration (`Pause` / `Skip` / `Reset`), live Web Audio waveform, and 3.5-second pause tolerance. |
| **Speech Engines** | Browser `SpeechRecognition` + on-device **Whisper-Tiny** (`onnx-community/whisper-tiny` via Transformers.js WASM) + client-side phonetic reconstruction + local **`espeak-ng`** WAV TTS (`/api/tts`). |
| **Safety & Edge Cases** | Low-confidence & medical confirmation (`Yes / No / Try again` + alternatives), ambient noise detection, India **112** emergency card (non-diagnostic), and **Offline Mode** with queued sync. |
| **4-Tab Interface** | **Speak**, **Practice** (real acoustic steadiness/duration scoring), **Progress** (baseline-compared charts + non-diagnostic notice), and **Role & Privacy** (Patient / Caregiver / Therapist switcher, personal vocabulary, JSON export, full deletion). |

---

## Project Structure

```text
swarasetu/
├── docker-compose.yml          # One-command startup on port 3000
├── Dockerfile                  # Node 20 Alpine + espeak-ng runtime
├── server.mjs                  # Static server + offline /api/tts WAV endpoint
├── .env.example                # Optional placeholder environment variables
├── LICENSE                     # MIT License
└── src/
    ├── App.tsx                 # Main 4-tab layout, state, offline sync queue
    ├── data/
    │   ├── languages.ts        # Modular Indian language packs
    │   └── demoData.ts         # Clearly labeled simulated clinical demo data
    ├── engines/
    │   ├── reconstructionEngine.ts  # Dysarthric & code-switched reconstruction
    │   ├── speechEngine.ts          # Web Audio monitor, STT, and TTS playback
    │   └── whisperEngine.ts         # On-device Whisper-Tiny WASM transcription
    └── components/
        ├── OnboardingModal.tsx
        ├── SpeakTab.tsx
        ├── PracticeTab.tsx
        ├── ProgressTab.tsx
        ├── RolePrivacyTab.tsx
        ├── EmergencyCard.tsx
        └── Waveform.tsx
```

---

## License

Released under the [MIT License](LICENSE).
