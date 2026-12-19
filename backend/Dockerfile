# =============================================================================
# What Got Lost? — FastAPI Backend Container (`backend/Dockerfile`)
#
# Overview:
# Production container image for deploying the FastAPI + Google GenAI
# evaluation API to Google Cloud Run (or any OCI-compatible runtime).
#
# Use Cases:
# 1. Google Cloud Run source deploy (`cd backend && gcloud run deploy --source .`).
# 2. Local container smoke testing (`docker build -t wgl-api backend`).
#
# Runtime Notes:
# - Never bake `backend/.env` or `GEMINI_API_KEY` into the image; `.dockerignore`
#   excludes `.env` files, and secrets must be supplied via runtime env vars or
#   Secret Manager.
# =============================================================================

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

EXPOSE 8080

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
