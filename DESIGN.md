# What Got Lost? — Architecture & Feature Design (`DESIGN.md`)

**What Got Lost?** is a multilingual, voice-first AI teach-back learning companion created for the **Google Gemini 4 Sprint (Education Track)**. Grounded in the Feynman / protégé teach-back method, the app helps learners test real understanding by explaining a topic in their own words and language, surfacing conceptual omissions or misconceptions ("what got lost"), guiding non-judgmental micro-recovery, and comparing their before-and-after explanations.

---

## 1. Architecture Overview

```mermaid
flowchart LR
    UI["Editorial React 19 + TS + Tailwind v4 UI\n7-Stage Guided Workspace"]
    Client["Typed Frontend API & Voice Layer\nassessmentApi.ts · useVoiceRecorder.ts · logger.ts"]
    Routes["FastAPI Modular Routes\nhealth.py · assessment.py"]
    Services["AI & Pedagogical Services\ngemini_service.py · prompts.py · comparison.py"]
    Seeds["Curated Seed Models\nseed_topics.py"]
    Gemini["Google Gemini Interactions API\n(google-genai >= 3.8.0)"]

    UI --> Client
    Client <-->|"JSON & Multipart Audio/Text (CORS)"| Routes
    Routes --> Seeds
    Routes --> Services
    Services <-->|"Structured Output & Multimodal Audio"| Gemini
```

### Design Principles
- **Editorial Educational Aesthetic**: Warm off-white background (`#F8FAFC`), crisp white cards with subtle borders (`#E2E8F0`), charcoal ink (`#0F172A`), muted slate secondary copy (`#475569`), and five semantic diagnostic status tokens (`captured` `#10B981`, `partial` `#F59E0B`, `lost` `#F43F5E`, `misunderstood` `#EA580C`, `recovered` `#0D9488`) with CSS `Lost → Recovered` reveal animations.
- **One Feature Per File**: Every backend concern and every frontend stage (`LandingStage`, `TopicStage`, `ExplainStage`, `AnalyzeStage`, `RecoverStage`, `ReExplainStage`, `CompareStage`), hook, helper, and API client lives in its own focused module with file-level documentation and function docstrings.
- **Centralized Configuration**: Model identifiers (`gemini-helium`), API URLs, timeouts, stage metadata, status visual tokens, and demo sample strings live exclusively in `backend/app/config.py` and `frontend/src/config.ts`.
- **Zero-Key-Leak & Zero-Blob-Spam Logging**: All backend and frontend function/API calls log sanitized parameters at `INFO` level—redacting credentials and stripping raw `bytes`, base64 strings, and `FormData` audio `Blob`s.
- **Immutable Baseline + Deterministic Comparison**: `App.tsx` preserves an immutable snapshot of `initialEvaluation` from Stage 3 while mutating working `currentEvaluations` during Stage 5 recovery; Stage 7 counts (`recovered_count`, `misconceptions_corrected_count`, `still_missing_count`) are computed 100% deterministically in Python.

---

## 2. Implemented Features (Milestones 1–4 Complete)

| Feature | Files | Summary |
|---|---|---|
| **Centralized Config** | `backend/app/config.py`, `frontend/src/config.ts` | Centralizes `GEMINI_MODEL=gemini-helium`, endpoints, timeouts, 7-stage descriptors, semantic status tokens, and Hinglish/recovery/revised demo samples. |
| **Safe Observability** | `backend/app/logging_utils.py`, `frontend/src/utils/logger.ts` | `@log_call`, `log_genai_call`, and `logFunctionCall` log calls/prompts/configs/outputs while stripping audio bytes/`Blob`s and redacting secrets. |
| **Assessment Backend Pipeline** | `schemas/assessment.py`, `data/seed_topics.py`, `services/prompts.py`, `services/comparison.py`, `services/gemini_service.py`, `routes/assessment.py` | Seed rubrics (`db-normalization`, `acid-properties`, `os-deadlocks`), custom rubric generation, `<student_input>` injection defense, multimodal voice/text evaluation, Socratic follow-up grading, and deterministic comparison API. |
| **Editorial Design System & Navigation** | `frontend/src/index.css`, `components/StageStepper.tsx`, `components/StatusBadge.tsx`, `components/ConnectionIndicator.tsx` | Light editorial palette, CSS `Lost → Recovered` reveal animations, animated status pills, compact health indicator, and clickable 7-step `StageStepper` header. |
| **Stage 1–3 Capture Flow** | `stages/LandingStage.tsx`, `stages/TopicStage.tsx`, `stages/ExplainStage.tsx`, `hooks/useVoiceRecorder.ts` | Multilingual framing, curated + custom topic selection, `MediaRecorder` voice capture + typed fallback, and 1-click Hinglish sample for `db-normalization`. |
| **Stage 4 Concept Analysis Dashboard** | `stages/AnalyzeStage.tsx`, `utils/assessmentHelpers.ts` | Qualitative summary strip, expandable transcript, status count pills, ~65% Concept Map cards with verbatim `evidence_quote` & **Probe Understanding →**, and ~35% sticky Diagnostic Probe panel. |
| **Stage 5 Diagnostic Recovery Loop** | `stages/RecoverStage.tsx` | Non-judgmental Socratic probes, voice + typed capture, 1-click *"Try Recovery Answer Sample"* for `update_anomaly`, and animated `Lost → Recovered` hero card updating live app state. |
| **Stage 6 & 7 Re-Explain, Compare & Viva-Ready English Bridge** | `stages/ReExplainStage.tsx`, `stages/CompareStage.tsx`, `components/VivaEnglishBridgeCard.tsx`, `App.tsx` | Recovered/missing reminder strip, expandable initial transcript, single-call `overall_feedback` + `english_bridge` (`TermUpgrade`, `EnglishBridge`) generation, deterministic summary pills, Before vs. After table, and collapsible **Viva-Ready English Bridge** card with 1-click Copy. |

---

## 3. Complete 7-Stage Learning Pipeline

```mermaid
flowchart LR
    S1["1. Landing"] --> S2["2. Topic"]
    S2 --> S3["3. Explain"]
    S3 --> S4["4. Analyze"]
    S4 --> S5["5. Recover"]
    S5 --> S6["6. Re-explain"]
    S6 --> S7["7. Compare"]
```

1. **Landing** (`LandingStage.tsx`): Frames the multilingual teach-back gap, displays live backend readiness, and launches **Start Teach-Back →**.
2. **Topic** (`TopicStage.tsx`): Selectable seed cards (`Database Normalization` recommended demo, `ACID Properties`, `OS Deadlocks`) + custom topic generator (`POST /api/topics/custom`).
3. **Explain** (`ExplainStage.tsx`): Browser `MediaRecorder` voice capture + typed fallback + *"Try Hinglish Demo Sample"* -> `POST /api/evaluate`.
4. **Analyze** (`AnalyzeStage.tsx`): Qualitative summary strip (no reductive percentage score), ~65% evidence-grounded Concept Map, and ~35% sticky Diagnostic Probe panel.
5. **Recover** (`RecoverStage.tsx`): Socratic diagnostic follow-up (`POST /api/diagnose-followup`) transitioning informal intuition from `Lost → Recovered` with teal reveal animation.
6. **Re-explain** (`ReExplainStage.tsx`): Reminder strip of recovered & missing concepts + second voice/text pass -> chains `POST /api/evaluate` and `POST /api/compare`.
7. **Compare** (`CompareStage.tsx`): Gemini qualitative `overall_feedback`, deterministic **Recovered / Misconceptions Corrected / Still Missing** counts, Before vs. After concept table, and **Try Another Topic** / **Practice This Topic Again** actions.
