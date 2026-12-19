"""
Domain & AI Services Package (`backend.app.services`)
=====================================================

Overview
--------
Contains the core pedagogical and AI orchestration services for
**What Got Lost?**, cleanly split across single-responsibility modules:

- `prompts.py`: Prompt-injection sandboxing (`<student_input>...</student_input>`)
  and structured prompt/system-instruction builders.
- `comparison.py`: Pure deterministic Python status-diff and recovery counter
  calculations for before-and-after teach-back comparisons.
- `gemini_service.py`: Google GenAI SDK (`client.interactions.create`) service
  layer supporting structured Pydantic decoding and multimodal audio/text inputs.

Use Cases
---------
1. **Route Decoupling**: Keeps FastAPI HTTP handlers thin and focused on transport
   validation and status codes.
2. **Offline Unit Testability**: Allows deterministic comparison rules and prompt
   sandboxing to be tested exhaustively without network calls.
"""
