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

## Connection to the Node application

The Node app uses demo polygons by default. Environment variables or reachable
satellite catalogs do not change those layers into a live satellite result.
For the optional pixel-processing path:

1. Start this Python service with its Earth Engine credentials configured.
2. Set `FASTAPI_BACKEND_URL=http://127.0.0.1:8000` in the Node app environment and restart Node.
3. Check `/api/health` on the Python service: `earth_engine_initialized` must be
   `true` and `mode` must be `LIVE`.
4. Submit an authenticated Node `POST /api/flood/analyze` as an admin or verifier,
   including `mode: "LIVE"`, `districtId`, `geometryGeojson` (Polygon or
   MultiPolygon), `geometrySource`, pre/post date windows, `polarization` (`VH`
   or `VV`) and `orbitDirection`. Supply a sourced analysis boundary; the
   application's generated demo district cells are not authoritative boundaries.
5. Poll the returned job. Node marks it LIVE only after a successful, validated
   backend response. Failed processing stays failed; it does not substitute demo
   results. Confidence and permanent-water area remain unknown when not supplied
   and calibrated by the backend.

The response currently contains an area estimate, not a flood polygon layer.
The existing map and exposure estimates remain DEMO. The Python service is a
reference implementation; real Earth Engine execution and detection accuracy
require deployment credentials and independent reference-mask validation.
