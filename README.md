# SellerCopilot AI

<p align="center">
  <img src="./sellercopilot-app/public/favicon.png" width="88" alt="SellerCopilot AI Logo" />
</p>

<h3 align="center">Your AI-Powered E-commerce Growth Copilot</h3>

<p align="center">
  An intelligent workspace helping independent sellers understand their business, create better marketing content, and make data-driven decisions.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?style=flat&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Vite-Build%20Tool-646CFF?style=flat&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-Styling-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Three.js-3D%20Experience-black?style=flat&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=flat&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Google_Gemini-AI%20Integration-8E75B2?style=flat&logo=googlegemini&logoColor=white" alt="Google Gemini" />
</p>

---

## 💡 Overview

Running an e-commerce business involves more than just selling products. Sellers need to understand sales performance, identify opportunities, and consistently create engaging marketing content.

**SellerCopilot AI** brings these capabilities together in one AI-powered workspace.

The platform combines interactive business experiences, AI-assisted marketing, business analytics, and voice-based assistance to simplify everyday business decisions.

## ✨ Key Features

### 🌐 Interactive Landing Experience
- Immersive 3D particle-based visual experience.
- Animated transitions and scroll-based storytelling.
- Responsive and modern interface.

### 🚀 AdGenius – AI Marketing Studio

A dedicated workspace for creating marketing content with AI.

**Social Media Studio**
- Generate social media captions.
- Create engaging hooks and hashtags.
- Develop content for different platforms.

**Advertisement Generator**
- Generate advertisement copy.
- Create compelling headlines.
- Generate calls to action (CTAs).

Both entry points are designed to lead to a shared AdGenius workspace.

### 📊 Smart Business Insights

A business analytics experience designed to turn uploaded sales data into meaningful information.

- Sales and revenue trend analysis.
- Monthly and weekly performance comparisons.
- Best- and low-performing product identification.
- Product and category performance analysis.
- AI-assisted business recommendations.

The intended workflow uses calculated metrics from uploaded data as the basis for AI-generated recommendations.

### 🎙️ Voice Assistant

A voice-oriented assistant designed to make business interactions more accessible.

The project explores multilingual support for Indian users, including:

- English
- Hindi
- Punjabi
- Bengali
- Tamil
- Telugu
- Marathi
- Gujarati
- Kannada
- Malayalam

---

## 🏗️ System Architecture

SellerCopilot AI follows a frontend-and-backend architecture, with AI services and business-data processing supporting the application.

```text
                    ┌──────────────────────┐
                    │         USER         │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │   React + Vite UI    │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
       ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐
       │  AdGenius   │  │  Insights   │  │Voice Assist.│
       └──────┬──────┘  └──────┬──────┘  └──────┬──────┘
              │                │                │
              └────────────────┼────────────────┘
                               │
                    ┌──────────▼───────────┐
                    │  Node.js / Express  │
                    │      Backend        │
                    └──────────┬───────────┘
                               │
                  ┌────────────┴────────────┐
                  │                         │
          ┌───────▼────────┐       ┌────────▼────────┐
          │  Gemini API    │       │ Data Processing │
          └────────────────┘       └─────────────────┘
```

### Business Insights – Data Flow

```text
       Sales CSV Upload
              │
              ▼
       File Validation
              │
              ▼
       Data Processing
              │
              ▼
       Metric Calculation
              │
       ┌──────┴─────────┐
       ▼                ▼
  Sales Analytics   Product Analytics
       │                │
       └───────┬────────┘
               ▼
        Business Insights
               │
               ▼
       AI Recommendations
```

### AdGenius – Content Generation

```text
         Seller Input
              │
              ▼
      Shared AdGenius Workspace
              │
        ┌─────┴──────┐
        ▼            ▼
   Social Media   Advertisement
      Studio       Generator
        │            │
        └─────┬──────┘
              ▼
       Gemini AI Service
              │
              ▼
      Generated Content
```

### Shared Workspace Navigation

```text
 Start Exploring Button       Dashboard AdGenius Tab
          │                            │
          └────────────┬───────────────┘
                       ▼
              Shared AdGenius Route
                       │
                       ▼
               AdGenius Workspace
                 ┌─────┴─────┐
                 ▼           ▼
             Social       Ad Generator
             Studio
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS |
| 3D Graphics | Three.js |
| Backend | Node.js, Express |
| AI Integration | Google Gemini API |
| Languages | JavaScript, TypeScript |
| Version Control | Git, GitHub |

---

## 📂 Project Structure

High-level project organization:

```text
SellerCopilotAI/
│
├── sellercopilot-app/
│   ├── public/
│   │   └── favicon.png
│   │
│   ├── src/
│   │   ├── adgenius/
│   │   ├── insights/
│   │   ├── voice/
│   │   ├── components/
│   │   ├── App.tsx
│   │   ├── Dashboard.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   │
│   ├── server.js
│   ├── vite.config.js
│   ├── package.json
│   └── .env.example
│
└── README.md
```

*This is a conceptual overview. Individual folders and files may differ in the current implementation.*

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js
- npm
- Git
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/rd-builds/SellerCopilotAI.git
```

### 2. Navigate to the Application

```bash
cd SellerCopilotAI/sellercopilot-app
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the application directory:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Get your API key from [Google AI Studio](https://aistudio.google.com/).

**Security note:** Keep API keys on the backend. Never expose private keys through frontend environment variables or commit them to GitHub.

### 5. Start the Application

Start the frontend:

```bash
npm run dev
```

If the backend runs separately, open another terminal and use the backend command configured in your project. For example:

```bash
node server.js
```

Refer to `package.json` for the available scripts.

---

## 🔮 Future Scope

- AI-powered product photoshoot generation.
- AI-generated video advertisements.
- Advanced sales forecasting.
- Deeper e-commerce platform integrations.
- Enhanced multilingual voice interactions.
- Personalized product and marketing recommendations.

---

## 🎯 Our Vision

We envision a future where independent sellers can access intelligent tools without needing complex analytics platforms, expensive marketing teams, or specialized technical knowledge.

SellerCopilot AI aims to bring business intelligence, creative marketing, and conversational AI into one accessible workspace.

<p align="center">
  <strong>One workspace. Smarter decisions. Better growth.</strong>
</p>

---

## 👥 Contributors

Built collaboratively with a focus on AI, e-commerce, and accessible business technology.

---

## 📄 License

No license has been specified yet. License information will be added when the project license is finalized.
