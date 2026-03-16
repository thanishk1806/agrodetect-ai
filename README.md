# 🌿 AgroDetect AI

Plant Disease Classification Engine — Team Mayhem | GenAI Forge Hackathon 2026

## Why the original code didn't work locally

The original code called the Anthropic API **directly from the browser**. This fails locally because:
1. **CORS** — Browsers block direct cross-origin calls to `api.anthropic.com`
2. **No API key** — The key was injected by Claude's sidebar environment, not available locally

The fix: a small **Node.js/Express backend** that proxies API calls server-side (where CORS doesn't apply and you control the API key via `.env`).

---

## Project Structure

```
agrodetect/
├── backend/
│   ├── server.js         ← Express proxy server
│   ├── package.json
│   └── .env.example      ← Copy to .env and add your API key
└── frontend/
    └── index.html        ← The full UI (open in browser after starting backend)
```

---

## Setup & Run

### 1. Get your Anthropic API Key
Go to https://console.anthropic.com → API Keys → Create key

### 2. Setup the backend
```bash
cd backend
npm install
cp .env.example .env
# Open .env and paste your API key:  ANTHROPIC_API_KEY=sk-ant-...
npm start
```
You should see: `✅ AgroDetect backend running at http://localhost:3001`

### 3. Open the frontend
Simply open `frontend/index.html` in your browser.  
*(No server needed for the frontend — it's a plain HTML file)*

> ⚠️ Make sure the backend is running before using the app.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Analysis failed: Failed to fetch" | Backend isn't running — run `npm start` in `/backend` |
| "ANTHROPIC_API_KEY not set" | Create `.env` file in `/backend` with your key |
| Port 3001 in use | Change `PORT=3002` in `.env` and update `API_BASE` in `index.html` line ~170 |
| CORS error in console | Make sure you're opening `index.html` directly, not via a different local server on a restricted port |
