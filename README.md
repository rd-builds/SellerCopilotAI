# SellerCopilot AI — Your AI-Powered Growth Partner

<div align="center">

**Turn your product data into smarter decisions, high-converting marketing, and hands-free multilingual store management.**

[![React](https://img.shields.io/badge/React-18+-09090B?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-4F46E5?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL_3D-2563EB?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-2.5_Flash-7C3AED?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev/)

</div>

---

## Overview

**SellerCopilot AI** is a unified, minimalist AI workspace built for independent e-commerce sellers, home-based businesses, and emerging brands. Instead of juggling disconnected spreadsheets, copywriting tools, and complicated analytics dashboards, sellers get one cohesive platform where **sales telemetry**, **AI marketing generation**, and **multilingual voice assistance** work together in real time.

> **Product Preview**
>
> ![SellerCopilot AI Hero & 3D Particle Globe](./docs/screenshots/hero-preview.png)
> *(Tip: Save your app screenshots inside `docs/screenshots/` to display them automatically on GitHub)*

---

## Core Modules

| Module | What It Does | Key Capabilities |
| :--- | :--- | :--- |
| **Interactive 3D Particle Engine** | Scroll-choreographed WebGL particle visualization | 2,850 particles smoothly morph across 7 scroll stages—from a geodesic globe in the hero to data waves, harmonic rings, and the SellerCopilot emblem. |
| **AdGenius Studio** | Instant AI marketing copy generator | Generates tailored **Product Descriptions**, **Instagram Captions**, **Hashtag Clusters**, and **Ad Copy** based on product attributes, target audience, and brand tone. |
| **Smart Business Insights** | Visual storefront analytics & CSV ingestion | Real-time KPI cards, interactive revenue trends, SKU unit-velocity bar charts, drag-and-drop `.csv` parsing, and automated merchandising recommendations. |
| **Multilingual Voice Copilot** | Hands-free conversational store manager | Continuous speech recognition + spoken dictation across **English & 10+ Indian languages** (`en-IN`, `hi-IN`, Hinglish, `pa-IN`, `bn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `gu-IN`, `kn-IN`, `ml-IN`). |

---

## System Architecture

SellerCopilot AI separates its frontend interactive workspaces, 3D WebGL engine, multilingual speech pipeline, and AI reasoning services into modular, maintainable layers:

```mermaid
graph TB
    subgraph Client["Frontend Workspace (React + Vite + Tailwind CSS)"]
        UI_Hero["Landing & 3D Particle Engine<br/>(Three.js WebGL + Scroll Scrubbing)"]
        UI_Dash["Unified Seller Dashboard<br/>(Dashboard.jsx)"]
        UI_AdG["AdGenius Studio<br/>(src/adgenius/)"]
        UI_Ins["Smart Business Insights<br/>(src/insights/ + CSV Parser)"]
        UI_Voice["Voice Assistant Console<br/>(Harmonic Waveform + Transcript)"]
    end

    subgraph VoiceLayer["Multilingual Audio & Speech Pipeline (src/voice/)"]
        STT["SpeechRecognitionSession<br/>(Continuous Buffer + Silence Debounce)"]
        TTS["speakText Engine<br/>(Native *-IN Voices + Cloud TTS Fallback)"]
        VoiceSvc["voiceCopilotService.js<br/>(Brand Onboarding + Context Guard)"]
    end

    subgraph Backend["Backend & AI Services (server.js / src/server/)"]
        API_Server["Node / Express API Gateway<br/>(/api/generate & Store Endpoints)"]
        Gemini["Google Gemini API<br/>(gemini-2.5-flash)"]
    end

    UI_Hero <--> UI_Dash
    UI_Ins -- "Draft Campaign Trigger" --> UI_AdG
    UI_Voice <--> STT
    UI_Voice <--> TTS
    UI_Voice <--> VoiceSvc
    VoiceSvc -- "Brand & Catalog Sync" --> UI_AdG
    VoiceSvc -- "REST / HTTPS" --> Gemini
    UI_AdG <--> API_Server
    UI_Ins <--> API_Server
    API_Server <--> Gemini
```

---

## End-to-End User & Data Flowcharts

### 1. Seller Data-to-Action Workflow
How raw store sales data turns into live marketing campaigns in three steps:

```mermaid
flowchart LR
    A["01. ANALYSE<br/>Upload store sales_data.csv"] --> B["CSV Telemetry Parser<br/>Computes Revenue, Orders,<br/>Best & Lowest SKUs"]
    B --> C["02. UNDERSTAND<br/>AI Recommendation Panel<br/>Flags underperforming SKUs"]
    C --> D["One-Click Bridge<br/>'Draft Campaign in AdGenius'"]
    D --> E["03. CREATE<br/>AdGenius Studio generates<br/>Ad Copy, Captions & Tags"]
```

### 2. Multilingual Voice Copilot Pipeline
How the Voice Assistant captures complete sentences without cutting off, learns the seller's brand first, and responds in both text and audio:

```mermaid
sequenceDiagram
    actor Seller
    participant Mic as voiceEngine.js (STT)
    participant Copilot as voiceCopilotService.js
    participant Gemini as Gemini 2.5 Flash
    participant Studio as AdGenius Studio
    participant Speaker as voiceEngine.js (TTS)

    Seller->>Mic: Speaks in English, Hindi, Punjabi, Tamil, etc.
    Mic->>Mic: Buffers continuous speech + 1.4s silence debounce
    Mic->>Copilot: Submits complete transcript + locale (e.g., hi-IN / pa-IN)
    alt Brand Profile Not Set Yet
        Copilot->>Gemini: Asks seller for Brand Name, Category & Products
    else Brand Profile Configured
        Copilot->>Gemini: Sends prompt + Brand Context + Store Analytics
    end
    Gemini-->>Copilot: Returns localized response + extracted brand/draft payload
    Copilot-->>Studio: Auto-populates product & campaign fields
    Copilot->>Speaker: Passes reply text + language code
    Speaker-->>Seller: Speaks response aloud (Native Voice or Cloud TTS stream)
```

---

## Project Structure

```text
sellercopilot-app/
├── public/                     # Static public assets
├── src/
│   ├── adgenius/               # AdGenius AI marketing generator components & logic
│   ├── insights/               # Smart Business Insights charts, KPIs & CSV parser
│   ├── server/                 # Modular server-side helpers & API handlers
│   ├── voice/                  # Multilingual Voice Assistant engine
│   │   ├── voiceEngine.js      # Continuous STT, silence debounce & *-IN TTS dictation
│   │   └── voiceCopilotService.js # Gemini integration, brand onboarding & fallback logic
│   ├── App.jsx                 # Application router (Landing Page <-> Dashboard)
│   ├── App.tsx                 # Full interactive landing page & Three.js particle globe
│   ├── Dashboard.jsx           # Authenticated merchant workspace dashboard
│   ├── index.css               # Tailwind CSS configuration & typography rules
│   └── main.jsx                # React DOM entry point
├── server.js                   # Express backend server for secure API proxying
├── .env.example                # Environment variable template
├── package.json                # Dependencies & scripts
└── vite.config.js              # Vite bundler & Tailwind plugin config
```

---

## Workspace Screenshots

| AdGenius — AI Marketing Studio | Smart Business Insights & CSV Analytics |
| :---: | :---: |
| ![AdGenius Studio](./docs/screenshots/adgenius-studio.png) | ![Smart Business Insights](./docs/screenshots/smart-insights.png) |

| Multilingual Voice Assistant | Interactive 3D Particle Symbol |
| :---: | :---: |
| ![Voice Assistant](./docs/screenshots/voice-assistant.png) | ![Final CTA Emblem](./docs/screenshots/particle-emblem.png) |

---

## Local Setup & Installation

### Prerequisites
* **Node.js** `v18+` installed on your machine
* A **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/sellercopilot-app.git
cd sellercopilot-app
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory (next to `package.json`) and add your Gemini API key:
```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```
*(Note: `.env` is git-ignored so your API key is never committed to GitHub.)*

### 4. Start the Application
Run the Vite frontend development server:
```bash
npm run dev
```
*(Optional)* If running the Express backend server alongside the frontend:
```bash
node server.js
```
Open **`http://localhost:5173`** in Google Chrome or Microsoft Edge for full Web Speech API and WebGL support.

---

## Supported Voice Languages

The Voice Assistant is tailored specifically for Indian and global independent sellers:
* **English** (`en-IN`) & **Hinglish**
* **Hindi** (`hi-IN`) — हिन्दी
* **Punjabi** (`pa-IN`) — ਪੰਜਾਬੀ
* **Bengali** (`bn-IN`) — বাংলা
* **Tamil** (`ta-IN`) — தமிழ்
* **Telugu** (`te-IN`) — తెలుగు
* **Marathi** (`mr-IN`) — मराठी
* **Gujarati** (`gu-IN`) — ગુજરાતી
* **Kannada** (`kn-IN`) — ಕನ್ನಡ
* **Malayalam** (`ml-IN`) — മലയാളം

---

<div align="center">
  <sub>Built with React, Three.js, Tailwind CSS, and Google Gemini. © 2026 SellerCopilot AI.</sub>
</div>
