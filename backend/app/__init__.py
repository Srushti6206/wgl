"""
Backend Application Package (`backend.app`)
===========================================

Overview
--------
Root package for the **What Got Lost?** FastAPI backend service. What Got Lost?
is a multilingual, voice-first AI teach-back learning companion built for the
Google Gemini 4 Sprint (Education track). Instead of passively quizzing learners,
the system invites students to explain a concept in their own words (and preferred
language), diagnoses conceptual gaps ("what got lost"), guides targeted recovery,
and compares their before-and-after explanations.

Use Cases
---------
1. **Service Initialization**: Exposes package-level metadata imported by the ASGI
   entrypoint (`backend.app.main:app`) when starting Uvicorn in local development
   or production containers.
2. **Modular Feature Discovery**: Organizes configuration (`config.py`), structured
   safe logging (`logging_utils.py`), Pydantic API contracts (`schemas/`), and HTTP
   route handlers (`routes/`) into dedicated single-responsibility modules.
3. **Standalone Tooling**: Allows standalone verification scripts (such as
   `backend/scripts/smoke_test_gemini.py`) to import centralized configuration
   and GenAI call-logging helpers without spinning up the HTTP server.
"""
