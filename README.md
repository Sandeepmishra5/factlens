# FactLens

**FactLens** is an AI-powered misinformation detection platform that analyzes news claims, video transcripts, and media text in real time — returning a verdict, confidence score, and source citation for every claim.

Built with Next.js 15, Python/Flask, Whisper (OpenAI), and the Google Fact Check Tools API.

> Formerly known as Veristream.

---

## How it works

1. **Input** — paste a claim, article text, or upload a video
2. **Transcription** — Whisper extracts speech from video to text
3. **Claim extraction** — the backend identifies verifiable factual statements
4. **Verification** — semantic similarity matching against Google Fact Check database using `sentence-transformers`
5. **Verdict** — returns True / Partially True / Misleading / False / Unverifiable with a confidence score and source link

---

## Project structure

```
/factlens
├── model/
│   ├── fact_checker.py       # Core ML pipeline (Flask + sentence-transformers)
│   ├── analyze_text.py       # CLI entry point for claim analysis
│   └── Dockerfile.backend
├── app/
│   ├── page.js               # Landing page
│   ├── analyze/page.js       # Analysis page
│   └── Dockerfile.frontend
├── components/
│   └── AnalysisResults.js    # Verdict display component
├── pages/api/
│   ├── analyze.js            # Proxies to Python backend
│   └── transcribe.js         # Handles video upload + Whisper
├── transcribe_video.py       # Whisper transcription script
├── docker-compose.yml
└── .env.example
```

---

## Setup

### 1. Environment variables

```bash
cp .env.example .env
# Fill in your GOOGLE_API_KEY
```

Get a free Google Fact Check Tools API key at:
https://developers.google.com/fact-check/tools/api

### 2. Run with Docker (recommended)

```bash
docker compose up --build
```

Open http://localhost:3000

### 3. Run locally (without Docker)

**Frontend:**
```bash
npm install
npm run dev
```

**Backend:**
```bash
cd model
pip install -r requirements.txt
python fact_checker.py
```

---

## Live deployment

Hosted on Microsoft Azure:
http://factlens.eastus.azurecontainer.io:3000/

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15, React 19, Tailwind CSS, shadcn/ui |
| Backend | Python 3, Flask |
| ML / NLP | sentence-transformers (`all-MiniLM-L6-v2`) |
| Transcription | OpenAI Whisper |
| Fact database | Google Fact Check Tools API |
| Deployment | Docker, Microsoft Azure |

---

## License

Apache License 2.0 — © 2025 Bhushan Sah, Roshan Kumar Singh, Shubham Kumar Jha

---

## Security note

Never commit your `.env` file or hardcode API keys in source files.
Use environment variables as shown in `.env.example`.
