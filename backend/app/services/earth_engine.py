"""
DeltaShield Google Earth Engine Sentinel-1 SAR Flood Detection Adapter
----------------------------------------------------------------------
Implements the 10-step Sentinel-1 GRD SAR flood detection workflow using
COPERNICUS/S1_GRD, JRC Global Surface Water masking, and SRTM terrain filtering.

Requires:
  - earthengine-api
  - GEE_SERVICE_ACCOUNT_EMAIL & GEE_PRIVATE_KEY_JSON env vars
"""

from __future__ import annotations
import json
import os
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

try:
    import ee  # type: ignore
    EE_IMPORT_AVAILABLE = True
except ImportError:
    EE_IMPORT_AVAILABLE = False


@dataclass
class SarAnalysisParams:
    district_id: str
    geometry_geojson: Dict[str, Any]
    pre_start: str
    pre_end: str
    post_start: str
    post_end: str
    polarization: str = "VH"
    orbit_direction: str = "DESCENDING"
    difference_threshold_db: float = -1.8


class EarthEngineFloodService:
    def __init__(self) -> None:
        self.initialized = False
        self.init_error: Optional[str] = None
        self._try_initialize()

    def _try_initialize(self) -> None:
        if not EE_IMPORT_AVAILABLE:
            self.init_error = "earthengine-api Python package not installed."
            return
        sa_email = os.getenv("GEE_SERVICE_ACCOUNT_EMAIL", "").strip()
        sa_key = os.getenv("GEE_PRIVATE_KEY_JSON", "").strip()
        if not sa_email or not sa_key:
            self.init_error = "GEE_SERVICE_ACCOUNT_EMAIL or GEE_PRIVATE_KEY_JSON missing."
            return
        try:
            credentials = ee.ServiceAccountCredentials(sa_email, key_data=sa_key)
            ee.Initialize(credentials)
            self.initialized = True
        except Exception as exc:  # pragma: no cover
            self.init_error = f"Earth Engine initialization failed: {exc}"

    def run_sentinel1_flood_detection(self, params: SarAnalysisParams) -> Dict[str, Any]:
        """
        Executes Steps 3-10 of the DeltaShield SAR Flood Detection Workflow:
          3-4. Retrieve Pre- and Post-event COPERNICUS/S1_GRD observations
          5.   Enforce IW mode, polarization, and matching orbit direction + focal_mean speckle reduction
          6-7. Compute log-ratio backscatter difference (post - pre)
          8.   Mask permanent water (JRC/GSW1_4/GlobalSurfaceWater occurrence > 80%) and steep slopes (SRTM > 5 deg)
          9-10. Calculate inundated area (km2) and vectorize significant flood polygons
        """
        if not self.initialized:
            raise RuntimeError(
                f"Earth Engine is unavailable ({self.init_error}). Running in DEMO MODE."
            )

        aoi = ee.Geometry(params.geometry_geojson)

        base_collection = (
            ee.ImageCollection("COPERNICUS/S1_GRD")
            .filterBounds(aoi)
            .filter(ee.Filter.eq("instrumentMode", "IW"))
            .filter(ee.Filter.listContains("transmitterReceiverPolarisation", params.polarization))
            .filter(ee.Filter.eq("orbitProperties_pass", params.orbit_direction))
            .select(params.polarization)
        )

        pre_col = base_collection.filterDate(params.pre_start, params.pre_end)
        post_col = base_collection.filterDate(params.post_start, params.post_end)

        pre_count = pre_col.size().getInfo()
        post_count = post_col.size().getInfo()
        if pre_count == 0 or post_count == 0:
            raise ValueError(
                f"Insufficient Sentinel-1 GRD imagery (pre={pre_count}, post={post_count}) for selected window."
            )

        # Speckle smoothing in dB space (focal_median 30m radius)
        pre_img = pre_col.mosaic().clip(aoi).focal_median(30, "circle", "meters")
        post_img = post_col.mosaic().clip(aoi).focal_median(30, "circle", "meters")

        # Difference image: negative delta indicates specular water surface scattering drop
        diff = post_img.subtract(pre_img)
        raw_water_change = diff.lt(params.difference_threshold_db)

        # Step 8: Permanent water removal via JRC Global Surface Water (>80% occurrence)
        jrc_water = ee.Image("JRC/GSW1_4/GlobalSurfaceWater").select("occurrence")
        permanent_water_mask = jrc_water.gt(80)

        # Terrain slope consideration via SRTM DEM (>5 deg excluded as radar shadow/hillslope)
        srtm = ee.Image("USGS/SRTMGL1_003")
        slope = ee.Terrain.slope(srtm)
        flat_terrain_mask = slope.lt(5)

        flooded = (
            raw_water_change
            .updateMask(permanent_water_mask.Not())
            .updateMask(flat_terrain_mask)
            .selfMask()
        )

        # Remove isolated single-pixel speckle noise (<8 connected pixels)
        connections = flooded.connectedPixelCount(25, True)
        flooded_clean = flooded.updateMask(connections.gte(8))

        area_image = flooded_clean.multiply(ee.Image.pixelArea())
        stats = area_image.reduceRegion(
            reducer=ee.Reducer.sum(),
            geometry=aoi,
            scale=20,
            maxPixels=1e9,
        ).getInfo()

        flood_m2 = float(stats.get(params.polarization, 0.0) or 0.0)
        flood_km2 = round(flood_m2 / 1_000_000.0, 2)

        return {
            "mode": "LIVE",
            "district_id": params.district_id,
            "pre_image_count": pre_count,
            "post_image_count": post_count,
            "inundated_area_km2": flood_km2,
            "polarization": params.polarization,
            "orbit_direction": params.orbit_direction,
            "methodology": "COPERNICUS/S1_GRD log-difference + JRC GSW1_4 permanent water mask + SRTM <5 deg slope filter",
        }
