# What Got Lost?

**What Got Lost?** is a multilingual, voice-first AI teach-back learning companion built for the **Google Gemini 4 Sprint (Education Track)**. Learners explain a concept aloud or in writing in their preferred language (English, Hindi, Marathi, or Hinglish), see precisely *what got lost* in their explanation, recover missing intuition through Socratic probing, re-explain, and bridge their own captured ideas into viva-ready formal English.

---

## Repository Structure

- `backend/` — Python FastAPI API (`fastapi`, `uvicorn[standard]`, `pydantic`, `python-dotenv`, `python-multipart`, `google-genai >= 3.8.0`) + Cloud Run `Dockerfile` and `.dockerignore`
- `frontend/` — React 19 + TypeScript + Vite + Tailwind CSS v4 7-stage teach-back UI
- `DESIGN.md` — System architecture, implemented features, and design decisions

---

## 7-Stage Learning Flow

`Landing → Topic → Explain → Analyze → Recover → Re-explain → Compare`

1. **Landing**: Frames the multilingual teach-back gap and displays live backend readiness (`/api/health`).
2. **Topic**: Choose a curated seed rubric (`Database Normalization`, `ACID Properties`, `OS Deadlocks`) or generate a custom rubric via Gemini (`POST /api/topics/custom`).
3. **Explain**: Record a voice explanation (`MediaRecorder`) or use the typed fallback (including a quick Hinglish demo sample for `db-normalization`).
4. **Analyze**: Evidence-grounded concept coverage map highlighting `captured`, `partial`, `lost`, and `misunderstood` concepts with verbatim quotes and a sticky diagnostic probe panel.
5. **Recover**: Non-judgmental Socratic follow-up probes (`POST /api/diagnose-followup`) that flip informal intuition from `Lost → Recovered`.
6. **Re-explain**: Deliver a cohesive second pass weaving in recovered concepts; chains `POST /api/evaluate` → `POST /api/compare`.
7. **Compare**: Deterministic before/after counts (**Recovered**, **Misconceptions Corrected**, **Still Missing**), per-concept shift table, Gemini coaching summary, and the collapsible **Viva-Ready English Bridge** card.

---

## Prerequisites

- **Python** 3.11+
- **Node.js** 20+ and `npm`
- **Google Gemini API Key** (AI Studio / Tier 3)

---

## 1. Local Backend Setup & Run

From the repository root (`wgl`):

```powershell
# 1. Create virtual environment & install dependencies
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# 2. Configure backend/.env (replace `your_api_key_here` with your real GEMINI_API_KEY)
#    Default model: GEMINI_MODEL=gemini-helium

# 3. Run offline unit & OpenAPI route tests (add --live for the Hinglish hero demo)
backend\.venv\Scripts\python.exe backend\scripts\test_pipeline.py
backend\.venv\Scripts\python.exe backend\scripts\smoke_test_gemini.py

# 4. Start FastAPI on http://localhost:8000
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Health check: `http://localhost:8000/api/health` · OpenAPI docs: `http://localhost:8000/docs`.

---

## 2. Local Frontend Setup & Run

In a second terminal from the repository root (`wgl`):

```powershell
cd frontend
npm install
npm run dev      # http://localhost:5173
npm run build    # Production TypeScript + Vite build
```

---

## 3. Deploy Backend to Google Cloud Run

From the `backend/` directory (`.dockerignore` excludes `.env`, `.venv/`, caches, and audio files so secrets are never baked into the image):

```powershell
cd backend
gcloud run deploy what-got-lost-api `
  --source . `
  --region us-central1 `
  --allow-unauthenticated `
  --set-env-vars "GEMINI_MODEL=gemini-helium,ALLOWED_ORIGINS=https://<your-frontend-origin>"
```

- Supply `GEMINI_API_KEY` at runtime via **Cloud Run Secret Manager** (`--set-secrets GEMINI_API_KEY=<secret-name>:latest`) or an environment variable (`--set-env-vars`), never inside `.env` or the container image.
- Point the deployed frontend at the Cloud Run service URL by setting `VITE_API_BASE_URL=https://<your-cloud-run-url>` when running `npm run build`.
