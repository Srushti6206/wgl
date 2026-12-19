"""
API Schemas Package (`backend.app.schemas`)
===========================================

Overview
--------
Holds Pydantic v2 request and response contracts for the **What Got Lost?**
HTTP API and Gemini structured-output schemas. Splitting schemas per feature
keeps validation logic decoupled from route handlers and GenAI orchestration.

Use Cases
---------
1. **HTTP Response Validation**: Guarantees FastAPI endpoints serialize strictly
   typed JSON payloads (e.g., `HealthResponse` for `/api/health`) and never
   accidentally expose internal secrets.
2. **OpenAPI Documentation**: Automatically populates interactive Swagger UI
   (`/docs`) field descriptions and examples.
3. **Structured Gemini Outputs**: Serves as the pattern for future Milestone 2+
   teach-back analysis, gap recovery, and comparison schemas.
"""
