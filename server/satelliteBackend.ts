import type { Polygon, MultiPolygon } from 'geojson';
import { finite } from './predictionMath';
export interface SatelliteAnalysisInput {
  district_id: string; geometry_geojson: Polygon | MultiPolygon;
  pre_flood_start: string; pre_flood_end: string; post_flood_start: string; post_flood_end: string;
  polarization: 'VH' | 'VV'; orbit_direction: 'ASCENDING' | 'DESCENDING';
}
export interface SatelliteAnalysisResult {
  mode: 'LIVE'; district_id: string; pre_image_count: number; post_image_count: number;
  inundated_area_km2: number; methodology: string;
}
function backendUrl(): string | null {
  const value = process.env.FASTAPI_BACKEND_URL?.trim();
  if (!value) return null;
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('Invalid satellite backend URL');
  return value.replace(/\/$/, '');
}
export function validAnalysisGeometry(value: unknown): value is Polygon | MultiPolygon {
  if (!value || typeof value !== 'object') return false;
  const geometry = value as Polygon | MultiPolygon;
  if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') return false;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return Array.isArray(polygons) && polygons.length > 0 && polygons.length <= 100 && polygons.every(polygon => Array.isArray(polygon) && polygon.length > 0 && polygon.every(ring =>
    Array.isArray(ring) && ring.length >= 4 && ring.length <= 10000 && ring.every(point => Array.isArray(point) && point.length >= 2 && finite(point[0]) && finite(point[1]) && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90) && ring[0][0] === ring.at(-1)![0] && ring[0][1] === ring.at(-1)![1]));
}
export async function getSatelliteBackendHealth() {
  const start = Date.now();
  try {
    const url = backendUrl();
    if (!url) return { configured: false, connected: false, latencyMs: null, note: 'Satellite processing backend is not configured' };
    const response = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(5000) });
    const data = await response.json();
    const connected = response.ok && data.earth_engine_initialized === true && data.mode === 'LIVE';
    return { configured: true, connected, latencyMs: Date.now() - start, note: connected ? 'Earth Engine backend responded; published results are checked separately' : 'Earth Engine backend is not ready' };
  } catch { return { configured: true, connected: false, latencyMs: Date.now() - start, note: 'Satellite processing backend is unreachable' }; }
}
export async function runSatelliteAnalysis(input: SatelliteAnalysisInput): Promise<SatelliteAnalysisResult> {
  const url = backendUrl();
  if (!url || !validAnalysisGeometry(input.geometry_geojson)) throw new Error('A configured backend and a valid authoritative analysis geometry are required');
  const response = await fetch(`${url}/api/flood/analyze`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`Satellite backend returned HTTP ${response.status}`);
  const data = await response.json();
  if (data.mode !== 'LIVE' || data.district_id !== input.district_id || !finite(data.inundated_area_km2) || data.inundated_area_km2 < 0 || !Number.isInteger(data.pre_image_count) || data.pre_image_count < 1 || !Number.isInteger(data.post_image_count) || data.post_image_count < 1 || typeof data.methodology !== 'string') throw new Error('Satellite backend returned an invalid or unverified result');
  return data as SatelliteAnalysisResult;
}
