"""
HTTP Routes Package (`backend.app.routes`)
==========================================

Overview
--------
Aggregates modular FastAPI `APIRouter` instances organized one-file-per-feature
for the **What Got Lost?** backend.

Use Cases
---------
1. **Feature Isolation**: Keeps health diagnostics (`routes/health.py`) cleanly
   separated from upcoming Milestone 2+ routes (topic setup, voice transcription,
   teach-back gap analysis, recovery prompts, and re-explanation comparison).
2. **Prefix Composition**: Allows `main.py` to mount all feature routers under
   the centralized `/api` prefix configured in `config.py`.
"""
