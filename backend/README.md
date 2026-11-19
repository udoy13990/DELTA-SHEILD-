# DeltaShield Production Backend (FastAPI + Google Earth Engine + Supabase)

This directory contains the production Python microservice and database schema for connecting DeltaShield to:

1. **Google Earth Engine** (`COPERNICUS/S1_GRD`, `JRC/GSW1_4/GlobalSurfaceWater`, `USGS/SRTMGL1_003`)
2. **Supabase PostgreSQL + PostGIS** with Row Level Security (RLS) across all 5 user roles (`farmer`, `contributor`, `verifier`, `admin`, `auditor`)
3. **Google Gemini API** (executed server-side)

## Environment Setup

```bash
python -m venv .venv
source .venv/bin/activate
pip install fastapi uvicorn earthengine-api pydantic google-genai supabase
```

Set required environment variables:
- `GEE_SERVICE_ACCOUNT_EMAIL`
- `GEE_PRIVATE_KEY_JSON`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

Run the FastAPI service:
```bash
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```
