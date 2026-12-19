# What Got Lost?

**What Got Lost?** is a multilingual, voice-first AI teach-back learning companion built for the **Google Gemini 4 Sprint (Education Track)**. Learners explain a concept aloud in their preferred language, see precisely *what got lost* in their mental model, receive targeted recovery guidance, and re-explain to measure conceptual growth.

---

## Repository Structure

- `backend/` — Python FastAPI API (`fastapi`, `uvicorn[standard]`, `pydantic`, `python-dotenv`, `google-genai >= 3.8.0`)
- `frontend/` — React 19 + TypeScript + Vite + Tailwind CSS v4 starter app
- `DESIGN.md` — System architecture, implemented features, and 7-stage learning loop outline

---

## Prerequisites

- **Python** 3.11+
- **Node.js** 20+ and `npm`
- **Google Gemini API Key** (AI Studio / Tier 3)

---

## 1. Backend Setup & Run (Local)

From the repository root (`wgl`):

```powershell
# 1. Create virtual environment (if not already created)
python -m venv backend\.venv

# 2. Install Python dependencies
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# 3. Configure your API key in backend/.env
#    Open backend/.env and replace `your_api_key_here` with your real GEMINI_API_KEY.
#    Default verified model: GEMINI_MODEL=gemini-helium

# 4. Run the standalone Gemini structured-JSON smoke test
backend\.venv\Scripts\python.exe backend\scripts\smoke_test_gemini.py

# 5. Start the FastAPI server on http://localhost:8000
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Verify health directly at `http://localhost:8000/api/health` (or interactive OpenAPI docs at `http://localhost:8000/docs`).

---

## 2. Frontend Setup & Run (Local)

Open a second terminal from the repository root (`wgl`):

```powershell
cd frontend

# 1. Install Node dependencies
npm install

# 2. Start Vite dev server on http://localhost:5173
npm run dev

# 3. Verify production TypeScript + Vite build
npm run build
```

Open `http://localhost:5173` in your browser to view the **What Got Lost?** starter header and live `/api/health` connection indicator.
