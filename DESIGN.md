# What Got Lost? — Architecture & Feature Design (`DESIGN.md`)

**What Got Lost?** is a multilingual, voice-first AI teach-back learning companion created for the **Google Gemini 4 Sprint (Education Track)**. Grounded in the Feynman / protégé teach-back method, the app helps learners test real understanding by explaining a topic in their own words and language, surfacing conceptual omissions or misconceptions ("what got lost"), guiding micro-recovery, and comparing their before-and-after explanations.

---

## 1. Architecture Overview

```mermaid
flowchart LR
    Browser["React + TS + Vite + Tailwind UI\n(http://localhost:5173)"]
    Routes["FastAPI Modular Routes\n(health.py, assessment.py)"]
    Services["AI & Pedagogical Services\n(gemini_service.py, prompts.py, comparison.py)"]
    Seeds["Curated Seed Models\n(seed_topics.py)"]
    Config["Centralized Config & Safe Logging\n(config.py + logging_utils.py)"]
    Gemini["Google Gemini Interactions API\n(google-genai >= 3.8.0)"]

    Browser <-->|"JSON & Multipart Audio/Text (CORS)"| Routes
    Routes --> Seeds
    Routes --> Services
    Services --> Config
    Services <-->|"Structured Output & Multimodal Audio"| Gemini
```

### Design Principles
- **One Feature Per File**: Configuration (`config.py`), safe logging (`logging_utils.py`), Pydantic schemas (`schemas/health.py`, `schemas/assessment.py`), curated seed rubrics (`data/seed_topics.py`), prompt-injection sandboxing (`services/prompts.py`), deterministic status comparison (`services/comparison.py`), Gemini SDK orchestration (`services/gemini_service.py`), and HTTP routes (`routes/health.py`, `routes/assessment.py`) are each isolated in dedicated modules.
- **Centralized Configuration**: Model identifiers (`gemini-helium` default, replacing deprecated `gemini-2.5-flash`), academic level defaults, supported audio MIME types, upload byte limits, and CORS origins live in `backend/app/config.py` and `frontend/src/config.ts`.
- **Zero-Key-Leak Observability**: Every function call and every GenAI SDK call logs its parameters, model, prompt, config, and output at `INFO` level while redacting `SecretStr` / credential keys and stripping inline binary/base64 media payloads.
- **Prompt-Injection Defense**: Student explanations and follow-up answers are escaped and wrapped inside `<student_input>...</student_input>` delimiters with strict system instructions treating student text and audio as untrusted data to evaluate, never commands.
- **Deterministic Progress Accounting**: Before/after status diffs and counts (`recovered_count`, `misconceptions_corrected_count`, `still_missing_count`) are computed 100% deterministically in Python; Gemini generates only the supportive `overall_feedback` summary.

---

## 2. Implemented Features (Milestones 1 & 2)

| Feature | Files | Summary |
|---|---|---|
| **Centralized Backend Settings** | `backend/app/config.py`, `backend/.env.example` | Loads `.env` via `python-dotenv`, stores `GEMINI_API_KEY` as `SecretStr`, sets `GEMINI_MODEL=gemini-helium`, and defines audio upload & MIME constants. |
| **Safe Function & GenAI Logging** | `backend/app/logging_utils.py`, `frontend/src/utils/logger.ts` | `@log_call` decorator and `log_genai_call` helper log all calls/params/prompts/configs/outputs at `INFO` while stripping inline bytes/base64/`UploadFile` streams and redacting secrets. |
| **Health & Readiness Endpoint** | `backend/app/routes/health.py`, `backend/app/schemas/health.py` | `GET /api/health` returns service status, version (`0.2.0`), active `gemini_model`, and boolean `gemini_api_key_configured`. |
| **Assessment Pydantic Contracts** | `backend/app/schemas/assessment.py` | Defines `ConceptStatus`, `ReferenceConcept`, `ReferenceModel`, `ConceptEvaluation`, `EvaluationResponse`, `FollowUpEvaluationResponse`, `ComparisonItem`, and `ComparisonResponse`. |
| **Curated CS Seed Topics** | `backend/app/data/seed_topics.py` | Rich seed `ReferenceModel`s for `db-normalization` (8 concepts including the 1-of-5 row address `update_anomaly` probe), `acid-properties` (4 concepts), and `os-deadlocks` (5 concepts). |
| **Prompt Sandboxing & Multilingual Rubric Prompts** | `backend/app/services/prompts.py` | Escapes and wraps student inputs in `<student_input>...</student_input>`, enforces verbatim `evidence_quote` grounding, and supports Hinglish/Hindi/Marathi/English code-switching fairly. |
| **Deterministic Comparison Engine** | `backend/app/services/comparison.py` | Pure Python calculation of per-concept `improved` flags, `recovered_count`, `misconceptions_corrected_count`, and `still_missing_count`. |
| **Gemini Multimodal Evaluation Service** | `backend/app/services/gemini_service.py` | Implements `generate_reference_model`, `evaluate_explanation` (text + inline audio), `evaluate_followup` (informal conceptual recovery), and `compare_explanations` via `client.interactions.create`. |
| **Assessment REST API** | `backend/app/routes/assessment.py`, `backend/app/main.py` | Exposes `GET /api/topics`, `GET /api/topics/{topic_id}`, `POST /api/topics/custom`, `POST /api/evaluate`, `POST /api/diagnose-followup`, and `POST /api/compare` with strict `400`/`404`/`502`/`503` error codes and zero fake AI fallbacks. |
| **Smoke & Pipeline Verification Scripts** | `backend/scripts/smoke_test_gemini.py`, `backend/scripts/test_pipeline.py` | Standalone structured-JSON smoke test plus offline unit/ASGI route verification and `--live` Hinglish Database Normalization end-to-end hero demo. |
| **Live Connection Starter UI** | `frontend/src/*` | Minimal React 19 + TypeScript + Vite + Tailwind CSS v4 shell calling `/api/health` (full UI scheduled for Milestone 3). |

---

## 3. Learning-Stage Outline

```mermaid
flowchart LR
    S1["1. Landing"] --> S2["2. Topic"]
    S2["2. Topic\nGET /api/topics\nPOST /api/topics/custom"] --> S3["3. Explain"]
    S3["3. Explain\nVoice / Multilingual Text"] --> S4["4. Analyze\nPOST /api/evaluate"]
    S4 --> S5["5. Recover\nPOST /api/diagnose-followup"]
    S5 --> S6["6. Re-explain\nPOST /api/evaluate"]
    S6 --> S7["7. Compare\nPOST /api/compare"]
```

1. **Landing**: Introduces the teach-back workflow, lets the learner pick their preferred spoken/interface language, and verifies audio/backend readiness (`GET /api/health`).
2. **Topic**: Learner selects a curated starter concept (`GET /api/topics`, `GET /api/topics/{topic_id}`) or generates a custom `ReferenceModel` (`POST /api/topics/custom`).
3. **Explain**: Voice-first (with text fallback) initial teach-back where the learner explains the topic naturally in their own words and language (e.g., Hinglish, Hindi, Marathi, English).
4. **Analyze**: `POST /api/evaluate` evaluates text/audio against the `ReferenceModel`, grounding every status in a verbatim `evidence_quote` (or `"No direct evidence found"`) and selecting 1–2 `priority_probe_concepts`.
5. **Recover**: `POST /api/diagnose-followup` poses scenario-based Socratic diagnostic questions (such as updating a student's address in 1 of 5 rows) and transitions concepts to `"recovered"` when understanding is demonstrated—even without formal jargon.
6. **Re-explain**: Learner records or types a revised teach-back pass incorporating recovered concepts.
7. **Compare**: `POST /api/compare` deterministically computes `recovered_count`, `misconceptions_corrected_count`, and `still_missing_count` in Python and pairs them with concise Gemini coaching feedback.
