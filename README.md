<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b9f0aaab-a9d9-46a5-80a2-13d12314ff7a

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

# Plant Care AI

An AI-powered botanical care, leaf scanning, and symptom triage web application built with **React**, **Vite**, **Tailwind CSS**, **TypeScript**, **Express**, and the **Google GenAI SDK (`@google/genai`)**.

---

## Key Features

- **Live Plant Scanner (`/api/scanner/analyze`):** Upload a plant leaf image (`JPG`, `PNG`, or `WebP`, up to `8 MB`) to identify the plant, check vitality score and health status (`Healthy`, `Needs Attention`, or `Critical`), inspect visual symptoms and causes, and get watering, sunlight, and treatment recommendations.
- **Plant Doctor Triage (`/api/doctor/diagnose`):** Combine observed leaf symptoms, optional photos, and gardener notes to generate ranked possible causes, immediate treatments, environment adjustments, and follow-up care reminders.
- **Collection-Aware Botanical Assistant (`/api/assistant/chat`):** Ask care questions with conversation context and tracked plant details, formatted with clear headings, bullet points, and bold highlights.
- **Personal Plant Collection & Care Hub:** Track saved plants, watering intervals, health analytics, and profile preferences locally in the browser.
- **Resilient Backend Proxy & Model Fallback:** Keeps `GEMINI_API_KEY` strictly on the Express server, validates image and text inputs, enforces request timeouts, and automatically falls back across Gemini models on temporary high-demand (`503`) errors.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express (`server.ts`), `tsx`, `dotenv`
- **AI Integration:** `@google/genai` with automatic model fallback (`gemini-3.6-flash` -> `gemini-3.5-flash-lite` -> `gemini-4-hydrogen`)

---

## Project Structure

```text
PLANT-CARE-AI/
├── server.ts                 # Express API proxy, input validation, fallback logic & Vite/static hosting
├── index.html                # App entry HTML and favicon
├── src/
│   ├── App.tsx               # Main application state and sections
│   ├── components/           # Scanner, Plant Doctor, Assistant Chat, Library, Analytics & Profile UI
│   ├── services/             # Frontend API service layer (`plantAiService.ts`)
│   ├── data/                 # Botanical presets and sample data
│   └── types/                # TypeScript interfaces
├── .env.example              # Environment variable template (safe to commit)
├── .gitignore                # Ignores `.env`, `node_modules`, build artifacts, etc.
└── package.json              # Scripts and dependencies
```

# Plant Care AI

An AI-powered botanical care, leaf scanning, and symptom triage web application built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Express**, and the **Google GenAI SDK (`@google/genai`)**.

---

## Overview

**Plant Care AI** helps plant owners and gardeners monitor plant health, diagnose leaf issues early, and get practical care answers in one place. The backend runs on Express (`server.ts`) so API keys stay secure on the server while serving the web application and handling AI requests reliably.

---

## Key Features

- **Live Plant Scanner (`/api/scanner/analyze`):** Upload a leaf image (`JPG`, `PNG`, or `WebP`, up to `8 MB`) to identify the plant, view a vitality score and health status (`Healthy`, `Needs Attention`, or `Critical`), inspect visual symptoms and root causes, and receive watering, sunlight, and treatment guidance.
- **Plant Doctor Triage (`/api/doctor/diagnose`):** Combine observed symptoms, optional leaf photos, and notes to get ranked possible causes, immediate steps, environment adjustments, and follow-up care reminders.
- **Collection-Aware Botanical Assistant (`/api/assistant/chat`):** Ask care questions with conversation history and tracked plant context, rendered cleanly with headings, bullet points, and bold highlights.
- **Personal Plant Collection & Care Hub:** Manage tracked plants, watering intervals, health analytics, and profile preferences locally in the browser.
- **Reliable Backend & Model Fallback:** Keeps `GEMINI_API_KEY` strictly on the server, validates inputs, enforces request timeouts, and automatically falls back across Gemini models (`gemini-3.6-flash` -> `gemini-3.5-flash-lite` -> `gemini-4-hydrogen`) during temporary high-demand (`503`) errors.

---
