# SwaraSetu — Technical & UX Specification

**SwaraSetu** (*Voice Bridge*) is a voice-first assistive communication and speech rehabilitation web prototype for Indian stroke survivors, elderly individuals, and neurological rehab patients with dysarthria or apraxia of speech.

## 1. Hackathon & Deployment Requirements
- **One-command Docker start**: `docker-compose.yml` exposes `3000:3000`, serving the built production web app (via `nginx` or Node static server) — never a default server page.
- **Zero-key startup**: Runs immediately with zero API keys and no `.env` file. Includes `.env.example` with placeholder values. Optional cloud LLM/STT key shows a clean `"Key not set — running local on-device engine"` status.
- **Original codebase**: Clean, modular TypeScript + React + Tailwind + Framer Motion (>300 lines of original domain logic & UI, zero bloat).

## 2. Supported Languages (Modular Registry)
- **Launch Languages**: Telugu (`te-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), English (`en-IN`).
- **Modular Architecture**: `src/data/languages.ts` defines a typed `LanguagePack` registry so additional Indian languages (Kannada, Malayalam, Marathi, Bengali, etc.) can be added by appending a pack.
- **Code-Switching**: Supports mixed regional + English words (e.g., `"Naaku water kavali"`, `"Mujhe pain ho raha hai"`, `"Enakku doctor venum"`), with a toggle to **Preserve Mixed-Language** or **Translate Fully**.

## 3. Core Voice Flow
1. **Onboarding & Consent**:
   - Speaks simple welcome instructions via TTS.
   - Explicit voice & local data consent checkbox + spoken/tap confirmation.
   - Language selector (`Telugu`, `Hindi`, `Tamil`, `English`).
   - **3-Phrase Calibration** with **Pause**, **Skip**, and **Reset** controls to establish baseline speaking rate (WPM/syllables-per-sec) and clarity profile.
2. **Listen**:
   - Single large, high-contrast microphone button (min 96px touch target) + **Hands-Free Mode** toggle.
   - Real-time Web Audio API (`AnalyserNode`) waveform visualization.
   - Prompt: `"I'm listening. Take your time."`
   - Long-pause tolerance (configurable silence window, e.g., 3.5s, never cutting off mid-utterance).
3. **Reconstruct & Score Confidence**:
   - Browser `SpeechRecognition` (`webkitSpeechRecognition` / `SpeechRecognition`) + `MediaRecorder` capture + client-side **Phonetic & Dysarthric Reconstruction Engine**:
     - Collapses stuttered/fragmented syllables (`"Na...ku...nee...llu...ka...vali."` -> `"నాకు నీళ్లు కావాలి."` / `"I want water"`).
     - Resolves code-switched tokens (`"Naaku water kavali"` -> `"నాకు నీళ్లు కావాలి."` or preserved `"Naaku water kavali"`).
     - Checks personal vocabulary first (family names, daily needs).
     - Computes an internal confidence score (`0–100%`) and classifies intent (`general`, `needs`, `medical`, `emergency`).
   - Also includes **Demo / Simulate Impaired Speech** presets (so judges/evaluators without a Telugu/Hindi/Tamil mic or in silent environments can test fragmented Telugu, mixed Hindi-English, Tamil, background noise, and emergency detection in one tap!).
4. **Confirm & Speak**:
   - **High confidence & non-medical**: Immediately speaks via `window.speechSynthesis` (natural regional voice) with **Replay**, **Speed** (`0.6x`–`1.4x`), **Volume**, **Translate**, and **Mixed / Full Language** toggle.
   - **Low confidence (<75%) OR any medical statement**: Never auto-speaks. Displays `"Is this what you wanted to say?"` with large **Yes** / **No** buttons, **2–3 alternative tap-to-speak choices**, and **Try again**.
5. **Learn**:
   - Confirmed corrections automatically save to the **Personal Vocabulary** list (persisted in `localStorage`), editable/deletable anytime.

## 4. Safety, Noise, Accents & Offline Edge Cases
- **Background Noise**: Web Audio RMS noise-floor monitor. If ambient noise exceeds threshold, never guesses — speaks & shows: `"There is too much background noise. Could you move closer to the microphone or repeat that?"`
- **Accents & Language Uncertainty**: Treats regional accents as normal variation. If language detection is unsure, prompts user to tap their language chip.
- **Sudden Stroke Signs / Emergency**: Detects emergency keywords (`chest pain`, `can't breathe`, `fall`, `stroke`, `numb`, `112`, `emergency`, plus regional equivalents `నొప్పి`, `అత్యవసరం`, `दर्द`, `मदद`, `வலி`, `உதவி`) or sudden severe clarity drop -> immediately displays high-contrast **112 India Emergency Card** (explicitly stating: *"SwaraSetu is an assistive communication tool and does not diagnose medical conditions."*).
- **Offline Mode**: Listens to `navigator.onLine` (plus a manual Offline Simulation toggle for testing). Displays **"Offline Mode"** badge, keeps local quick-phrase cards & emergency messages active, and queues voice/vocabulary sync items until back online.

## 5. 4-Tab High-Contrast Accessible UI
- **Tab 1: Speak** — Big mic button, Hands-Free toggle, live waveform, reconstructed text + confidence badge, confirmation / alternatives card, TTS controls, Quick-Phrase cards (Water, Pain, Help, Doctor, Washroom, Family), Personal Vocabulary, 112 Emergency Card, Offline badge.
- **Tab 2: Practice** — Guided vowel (`ఆ / आ / ஆ / Ahh`) and daily word/phrase exercises with real mic recording, live waveform, pace & clarity feedback, and baseline comparison.
- **Tab 3: Progress** — Baseline-compared Clarity (%) and Speaking Rate (WPM) charts (SVG/Recharts), clearly labeled **Simulated Clinical Demo Data** + live session entries, and a **Non-Diagnostic Change Alert** recommending a doctor/speech-therapist visit when clarity dips.
- **Tab 4: Role & Privacy** — **Patient / Caregiver / Therapist** role switcher adapting the UI context, explicit consent toggles, Personal Vocabulary manager, Data Export (JSON), and Delete All Data controls, plus API key status.
