"""
DeltaShield FastAPI Reference Backend
-------------------------------------
Production REST API specification for deploying DeltaShield's Python geospatial
and Google Earth Engine pipeline on Render or Cloud Run.
"""

from __future__ import annotations
import os
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .services.earth_engine import EarthEngineFloodService, SarAnalysisParams

app = FastAPI(
    title="DeltaShield Flood Intelligence API",
    description="Sentinel-1 SAR flood detection, Supabase persistence, and Gemini analysis backend.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "*")],
    allow_methods=["*"],
    allow_headers=["*"],
)

gee_service = EarthEngineFloodService()


class AnalyzeFloodRequest(BaseModel):
    district_id: str = Field(..., examples=["sunamganj"])
    geometry_geojson: dict
    pre_flood_start: str = Field(..., examples=["2024-05-01"])
    pre_flood_end: str = Field(..., examples=["2024-05-20"])
    post_flood_start: str = Field(..., examples=["2024-06-16"])
    post_flood_end: str = Field(..., examples=["2024-06-22"])
    polarization: str = Field("VH", pattern="^(VH|VV)$")
    orbit_direction: str = Field("DESCENDING", pattern="^(ASCENDING|DESCENDING)$")


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "earth_engine_initialized": gee_service.initialized,
        "earth_engine_note": gee_service.init_error or "Connected",
        "mode": "LIVE" if gee_service.initialized else "DEMO",
    }


@app.post("/api/flood/analyze")
def analyze_flood(payload: AnalyzeFloodRequest):
    if not gee_service.initialized:
        raise HTTPException(
            status_code=503,
            detail={
                "mode": "DEMO",
                "message": "Google Earth Engine credentials are not configured.",
                "reason": gee_service.init_error,
            },
        )
    params = SarAnalysisParams(
        district_id=payload.district_id,
        geometry_geojson=payload.geometry_geojson,
        pre_start=payload.pre_flood_start,
        pre_end=payload.pre_flood_end,
        post_start=payload.post_flood_start,
        post_end=payload.post_flood_end,
        polarization=payload.polarization,
        orbit_direction=payload.orbit_direction,
    )
    return gee_service.run_sentinel1_flood_detection(params)
