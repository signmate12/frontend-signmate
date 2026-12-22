# SignMate Frontend

Next.js 16 + TypeScript web application and Manifest V3 Chrome Extension for **SignMate** — real-time Cambodian Sign Language (KSL) translation, dataset contribution, and model management.

---

## Key Features

- **Live Camera KSL Translation & Offline Edge AI (PWA)**:
  - Runs MediaPipe 21-joint hand landmark extraction in-browser with dual-hand tracking and skeletal overlay.
  - Syncs quantized `float16` model weights from `GET /api/v1/models/active/weights` with `ETag` caching (`lib/local-predictor.ts`) — seamlessly falling back to **on-device Edge AI** when offline or when the backend is unreachable.
  - **Velocity-Based Boundary Gating** (`lib/recognition.ts`): Tracks frame-to-frame wrist/fingertip motion energy (`v_t`) to unlock consecutive and repeated signs on stroke-to-hold transitions while suppressing `non_signing` / `idle` frames.
- **Bilingual Khmer & English Output + Khmer TTS Fallback**:
  - Smooths recognized gloss sequences into natural Khmer and English sentences.
  - Automatically falls back to backend cached Khmer TTS (`POST /api/v1/tts/speak`) when the browser lacks a local `km` Web Speech voice (`lib/speech.ts`).
- **Guided Sign Contribution Studio & Active-Learning Triage**:
  - Record and upload consented KSL sign clips directly from the browser (`components/guided-sign-contribution-modal.tsx`).
  - Opt-in landmark attachment on prediction feedback and 1-click admin dataset promotion (`components/prediction-feedback-modal.tsx`, `components/prediction-feedback-triage-card.tsx`).
- **Admin Portal & Model Benchmarking**:
  - Upload `.npz` or `.onnx` models, compare candidate Macro F1 / latency metrics against the active model, live-test candidates, and hot-reload or roll back releases.
- **Manifest V3 Video Call Chrome Extension (`public/extension/`, v1.3.0)**:
  - Live KSL captions overlay for **Google Meet, Zoom, and Microsoft Teams**.
  - Uses synced local Edge AI weights (`edge-predictor.js`) and persistent `WS /api/v1/predictions/stream?mode=dynamic` streaming with motion-energy gating (zero HTTP `/predictions/image` polling).

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **Styling & UI**: Tailwind CSS, Radix UI / shadcn components, Lucide Icons
- **Vision & Edge ML**: `@mediapipe/tasks-vision`, custom `Float32Array` local predictor (`< 1e-5` parity with Python backend)
- **Auth**: Keycloak OIDC (Authorization Code + PKCE)
- **Testing**: Vitest, Testing Library, ESLint

---

## Quick Start (Local Development)

Start the SignMate backend stack first, then run:

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.local`)

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | FastAPI backend URL (default: `http://localhost:8000`) |
| `NEXT_PUBLIC_KEYCLOAK_URL` | Keycloak base URL (default: `http://localhost:8080`) |
| `NEXT_PUBLIC_KEYCLOAK_REALM` | Keycloak realm name (default: `signmate`) |
| `NEXT_PUBLIC_KEYCLOAK_CLIENT_ID` | Public PKCE client ID (default: `signmate-web`) |
| `NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS` | Set `"true"` only in demo/presenter environments |

> Never place private secrets in `NEXT_PUBLIC_*` variables.

---

## Main Routes

- `/` — Public landing page and product overview
- `/login`, `/signup`, `/register` — Keycloak authentication flows
- `/dashboard` — Live detection lab, text-to-sign playback, history, and role-based workspaces
- `/translate` — Redirects to `/dashboard?tab=detection`
- `/datasets`, `/datasets/[id]` — Dataset catalog, analytics, and Guided Sign Contribution Studio
- `/admin` — Model registry, training jobs, benchmarking, and feedback triage

---

## Scripts

```bash
npm run dev      # Start Next.js development server
npm run lint     # Run ESLint across the project
npm test         # Run Vitest unit & component tests
npm run build    # Build production bundle
```

---

## Loading the Chrome Extension Locally

1. Open `chrome://extensions` in Chrome and enable **Developer mode**.
2. Click **Load unpacked** and select `public/extension/`.
3. Open the extension popup to configure your SignMate API URL and Bearer token, then join a Google Meet, Zoom, or Teams call and click **Start KSL**.
