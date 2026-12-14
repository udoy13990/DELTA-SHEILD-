import { DIVISIONS, RAW_64_DISTRICTS } from '../src/data/bangladeshGeo';
import { finite, utcDate } from './predictionMath';
import { hourlyRain, recentFlow } from './telemetryMath';
import type {
  DistrictLiveSnapshot,
  DistrictRecord,
  LiveDistrictTelemetry,
  LiveEonetEvent,
  LiveRiverStation,
  LiveSatelliteScene,
  LiveTelemetrySummary,
} from '../src/types';

interface StationMeta {
  id: string;
  districtId: string;
  riverName: string;
  riverNameBn: string;
  lat: number;
  lng: number;
}

const BANGLADESH_STATIONS: StationMeta[] = [
  {
    id: 'st-sylhet-surma',
    districtId: 'sylhet',
    riverName: 'Surma River (Sylhet)',
    riverNameBn: 'সুরমা নদী (সিলেট)',
    lat: 24.8949,
    lng: 91.8687,
  },
  {
    id: 'st-sunamganj-haor',
    districtId: 'sunamganj',
    riverName: 'Surma–Tanguar Basin (Sunamganj)',
    riverNameBn: 'সুরমা-টাঙ্গুয়ার অববাহিকা (সুনামগঞ্জ)',
    lat: 25.0658,
    lng: 91.395,
  },
  {
    id: 'st-kurigram-brahmaputra',
    districtId: 'kurigram',
    riverName: 'Brahmaputra–Dharla (Kurigram)',
    riverNameBn: 'ব্রহ্মপুত্র-ধরলা (কুড়িগ্রাম)',
    lat: 25.8054,
    lng: 89.6362,
  },
  {
    id: 'st-sirajganj-jamuna',
    districtId: 'sirajganj',
    riverName: 'Jamuna River (Sirajganj)',
    riverNameBn: 'যমুনা নদী (সিরাজগঞ্জ)',
    lat: 24.4534,
    lng: 89.7007,
  },
  {
    id: 'st-rajshahi-padma',
    districtId: 'rajshahi',
    riverName: 'Padma River (Rajshahi)',
    riverNameBn: 'পদ্মা নদী (রাজশাহী)',
    lat: 24.3745,
    lng: 88.6042,
  },
  {
    id: 'st-chandpur-meghna',
    districtId: 'chandpur',
    riverName: 'Lower Meghna (Chandpur)',
    riverNameBn: 'নিম্ন মেঘনা (চাঁদপুর)',
    lat: 23.2333,
    lng: 90.6713,
  },
  {
    id: 'st-dhaka-buriganga',
    districtId: 'dhaka',
    riverName: 'Buriganga–Turag (Dhaka)',
    riverNameBn: 'বুড়িগঙ্গা-তুরাগ (ঢাকা)',
    lat: 23.8103,
    lng: 90.4125,
  },
  {
    id: 'st-chattogram-karnaphuli',
    districtId: 'chattogram',
    riverName: 'Karnaphuli–Halda (Chattogram)',
    riverNameBn: 'কর্ণফুলী-হালদা (চট্টগ্রাম)',
    lat: 22.3569,
    lng: 91.7832,
  },
];

// Upstream Cherrapunji / Meghalaya model point; this is not a physical rain gauge.
const CHERRAPUNJI_LAT = 25.2702;
const CHERRAPUNJI_LNG = 91.7323;

const CACHE_TTL_MS = 10 * 60 * 1000;
let cachedSummary: { expiresAt: number; data: LiveTelemetrySummary } | null = null;
let cachedElevations: number[] | null = null;
const districtCache = new Map<string, { expiresAt: number; data: DistrictLiveSnapshot }>();

export function weatherCodeToBn(code: number | null): string {
  if (code === null || Number.isNaN(code)) return 'তথ্য অনুপলব্ধ';
  if (code === 0) return 'পরিষ্কার আকাশ';
  if (code === 1 || code === 2) return 'আংশিক মেঘলা';
  if (code === 3) return 'মেঘলা আকাশ';
  if (code === 45 || code === 48) return 'কুয়াশাচ্ছন্ন';
  if (code >= 51 && code <= 57) return 'গুঁড়ি গুঁড়ি বৃষ্টি';
  if (code >= 61 && code <= 63) return 'হালকা-মাঝারি বৃষ্টি';
  if (code >= 65 && code <= 67) return 'ভারী বর্ষণ';
  if (code >= 80 && code <= 82) return 'বৃষ্টির ঝাপটা';
  if (code >= 95) return 'বজ্রঝড় ও ভারী বৃষ্টি';
  return 'স্বাভাবিক আবহাওয়া';
}

interface Probe<T> { data: T | null; latencyMs: number; error: string | null; checkedAt: string }
async function probe<T>(url: string): Promise<Probe<T>> {
  const start = Date.now();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { data: await response.json() as T, latencyMs: Date.now() - start, error: null, checkedAt: new Date().toISOString() };
  } catch (error) { return { data: null, latencyMs: Date.now() - start, error: error instanceof Error ? error.name + ': ' + error.message : 'Network error', checkedAt: new Date().toISOString() }; }
}
interface FloodResponse { daily?: { time?: string[]; river_discharge?: Array<number | null> } }
interface WeatherResponse {
  current?: { time?: string; temperature_2m?: number | null; relative_humidity_2m?: number | null; wind_speed_10m?: number | null; weather_code?: number | null };
  hourly?: { time?: string[]; precipitation?: Array<number | null> };
  daily?: { time?: string[]; precipitation_sum?: Array<number | null> };
}
interface StacFeature { id: string; bbox?: number[]; properties?: { datetime?: string; 'sat:orbit_state'?: string; 'eo:cloud_cover'?: number }; assets?: { rendered_preview?: { href?: string }; thumbnail?: { href?: string } } }
interface StacResponse { features?: StacFeature[] }
interface EonetResponse { events?: Array<{ id: string; title: string; link: string; categories?: Array<{ title: string }>; geometry?: Array<{ date: string; coordinates?: number[] }> }> }
const asArray = <T,>(value: T | T[] | null): T[] => Array.isArray(value) ? value : value ? [value] : [];
const nullable = (value: unknown) => finite(value) ? value : null;
function weatherMetrics(weather?: WeatherResponse) {
  const dates = weather?.hourly?.time ?? [], rains = weather?.hourly?.precipitation ?? [];
  const currentTime = weather?.current?.time;
  const stamp = currentTime ? Date.parse(currentTime.endsWith('Z') ? currentTime : `${currentTime}Z`) : NaN;
  const current = finite(stamp) && Math.abs(Date.now() - stamp) <= 3 * 3600000 ? weather?.current : undefined;
  return { temperatureC: nullable(current?.temperature_2m), humidityPct: nullable(current?.relative_humidity_2m),
    windSpeedKmh: nullable(current?.wind_speed_10m), weatherCode: nullable(current?.weather_code),
    rain24hMm: hourlyRain(dates, rains, 24, false), rain72hMm: hourlyRain(dates, rains, 72, false), forecastRain3dMm: hourlyRain(dates, rains, 72, true) };
}
function scene(feature: StacFeature, optical: boolean): LiveSatelliteScene {
  return { id: feature.id, collection: optical ? 'sentinel-2-l2a' : 'sentinel-1-rtc', mission: optical ? 'Sentinel-2 Optical' : 'Sentinel-1 SAR',
    datetime: feature.properties?.datetime ?? '', orbitState: feature.properties?.['sat:orbit_state'], cloudCoverPercent: nullable(feature.properties?.['eo:cloud_cover']),
    previewUrl: optical ? feature.assets?.thumbnail?.href : feature.assets?.rendered_preview?.href, bbox: feature.bbox ?? [],
    sourceProvider: optical ? 'Element84 Earth Search STAC' : 'Microsoft Planetary Computer STAC' };
}
function stacUrl(optical: boolean, bbox: string): string {
  const now = new Date(), start = new Date(now.getTime() - 45 * 86400000);
  return `${optical ? 'https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a' : 'https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=sentinel-1-rtc'}&bbox=${bbox}&limit=6&sortby=${optical ? '-properties.datetime' : '-datetime'}&datetime=${encodeURIComponent(start.toISOString() + '/' + now.toISOString())}`;
}
const districtSeries = new Map<string, { dates: string[]; discharge: Array<number | null>; rain: Array<number | null> }>();
let summaryRequest: Promise<LiveTelemetrySummary> | null = null;
export async function getLiveTelemetrySummary(forceRefresh = false): Promise<LiveTelemetrySummary> {
  if (!forceRefresh && cachedSummary && cachedSummary.expiresAt > Date.now()) return cachedSummary.data;
  if (summaryRequest) return summaryRequest;
  summaryRequest = loadSummary().finally(() => { summaryRequest = null; });
  return summaryRequest;
}
async function loadSummary(): Promise<LiveTelemetrySummary> {
  const allLats = RAW_64_DISTRICTS.map(d => d.lat).join(','), allLngs = RAW_64_DISTRICTS.map(d => d.lng).join(',');
  const [flood, weather, elevation, s1, s2, eonet] = await Promise.all([
    probe<FloodResponse | FloodResponse[]>(`https://flood-api.open-meteo.com/v1/flood?latitude=${allLats}&longitude=${allLngs}&daily=river_discharge&past_days=30&forecast_days=7&timezone=GMT`),
    probe<WeatherResponse | WeatherResponse[]>(`https://api.open-meteo.com/v1/forecast?latitude=${allLats},${CHERRAPUNJI_LAT}&longitude=${allLngs},${CHERRAPUNJI_LNG}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&hourly=precipitation&daily=precipitation_sum&past_days=4&forecast_days=4&timezone=GMT`),
    cachedElevations ? Promise.resolve({ data: { elevation: cachedElevations }, latencyMs: 0, error: null, checkedAt: new Date().toISOString() }) : probe<{ elevation?: number[] }>(`https://api.open-meteo.com/v1/elevation?latitude=${allLats}&longitude=${allLngs}`),
    probe<StacResponse>(stacUrl(false, '88.0,20.6,92.7,26.6')),
    probe<StacResponse>(stacUrl(true, '88.0,20.6,92.7,26.6')),
    probe<EonetResponse>('https://eonet.gsfc.nasa.gov/api/v3/events?category=floods,severeStorms&status=open&limit=30'),
  ]);
  const floods = asArray(flood.data), weathers = asArray(weather.data);
  if (elevation.data?.elevation?.length === RAW_64_DISTRICTS.length) cachedElevations = elevation.data.elevation;
  const division = new Map(DIVISIONS.map(d => [d.id, d.nameBn]));
  const districtsLive: LiveDistrictTelemetry[] = RAW_64_DISTRICTS.map((district, index) => {
    const metrics = weatherMetrics(weathers[index]), flow = recentFlow(floods[index]?.daily?.time ?? [], floods[index]?.daily?.river_discharge ?? []);
    districtSeries.set(district.id, { dates: floods[index]?.daily?.time ?? [], discharge: floods[index]?.daily?.river_discharge ?? [], rain: (floods[index]?.daily?.time ?? []).map(date => { const dayIndex = weathers[index]?.daily?.time?.indexOf(date) ?? -1; const value = weathers[index]?.daily?.precipitation_sum?.[dayIndex]; return finite(value) && value >= 0 ? value : null; }) });
    return { districtId: district.id, nameBn: district.nameBn, nameEn: district.nameEn, divisionBn: division.get(district.divisionId) ?? district.divisionId,
      ...metrics, weatherLabelBn: weatherCodeToBn(metrics.weatherCode), elevationM: nullable(cachedElevations?.[index]),
      currentDischargeM3s: flow.current, meanBaselineM3s: flow.baseline, sevenDayPeakM3s: flow.peak, dischargeRatio: flow.ratio, signalLevel: flow.signal };
  });
  const stations: LiveRiverStation[] = BANGLADESH_STATIONS.map(meta => {
    const index = RAW_64_DISTRICTS.findIndex(d => d.id === meta.districtId), live = districtsLive[index], daily = floods[index]?.daily;
    return { ...meta, currentDischargeM3s: live.currentDischargeM3s, meanForecastM3s: live.meanBaselineM3s, maxForecastM3s: live.sevenDayPeakM3s, sevenDayPeakM3s: live.sevenDayPeakM3s,
      dischargeRatio: live.dischargeRatio, signalLevel: live.signalLevel, rain24hMm: live.rain24hMm, rain72hMm: live.rain72hMm, dailyDates: daily?.time ?? [], dailyDischargeM3s: daily?.river_discharge ?? [] };
  });
  const sentinel1Scenes = (s1.data?.features ?? []).map(feature => scene(feature, false));
  const sentinel2Scenes = (s2.data?.features ?? []).map(feature => scene(feature, true));
  const eonetFloodEvents = (eonet.data?.events ?? []).map(event => {
    const geometry = event.geometry?.at(-1);
    return { id: event.id, title: event.title, category: event.categories?.[0]?.title ?? 'Unknown', date: geometry?.date ?? '', lat: geometry?.coordinates?.[1], lng: geometry?.coordinates?.[0], link: event.link };
  });
  const openFloodAvailable = districtsLive.some(d => d.currentDischargeM3s !== null);
  const openWeatherAvailable = districtsLive.some(d => d.temperatureC !== null && d.rain24hMm !== null);
  const sourceHealth: NonNullable<LiveTelemetrySummary['sourceHealth']> = {};
  for (const [id, result, valid] of [['weather', weather, openWeatherAvailable], ['glofas', flood, openFloodAvailable], ['sentinel1', s1, Array.isArray(s1.data?.features)], ['sentinel2', s2, Array.isArray(s2.data?.features)], ['eonet', eonet, Array.isArray(eonet.data?.events)]] as const) {
    sourceHealth[id] = { connected: valid, latencyMs: result.latencyMs, checkedAt: result.checkedAt, error: result.error ?? (valid ? null : 'No valid response values') };
  }
  const upstream = weatherMetrics(weathers[RAW_64_DISTRICTS.length]);
  const summary: LiveTelemetrySummary = { fetchedAt: new Date().toISOString(), sourceHealth, eonetAvailable: Array.isArray(eonet.data?.events), openFloodAvailable, openWeatherAvailable,
    openStacAvailable: sentinel1Scenes.length > 0 || sentinel2Scenes.length > 0, upstreamMeghalayaRain24hMm: upstream.rain24hMm, upstreamMeghalayaRain72hMm: upstream.rain72hMm,
    stations, districtsLive, sentinel1Scenes, sentinel2Scenes, eonetFloodEvents };
  cachedSummary = { data: summary, expiresAt: Date.now() + (openFloodAvailable && openWeatherAvailable ? CACHE_TTL_MS : 60000) };
  return summary;
}
export async function getDistrictLiveSnapshot(district: DistrictRecord): Promise<DistrictLiveSnapshot> {
  const cached = districtCache.get(district.id);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  const bbox = `${district.lng - .35},${district.lat - .35},${district.lng + .35},${district.lat + .35}`;
  const [summary, s1, s2] = await Promise.all([getLiveTelemetrySummary(), probe<StacResponse>(stacUrl(false, bbox)), probe<StacResponse>(stacUrl(true, bbox))]);
  const live = summary.districtsLive.find(d => d.districtId === district.id), series = districtSeries.get(district.id);
  const snapshot: DistrictLiveSnapshot = { districtId: district.id, districtName: district.nameEn, fetchedAt: summary.fetchedAt,
    currentDischargeM3s: live?.currentDischargeM3s ?? null, sevenDayPeakM3s: live?.sevenDayPeakM3s ?? null, meanBaselineM3s: live?.meanBaselineM3s ?? null,
    dischargeRatio: live?.dischargeRatio ?? null, signalLevel: live?.signalLevel ?? 'Unassessed', rainTodayMm: live?.rain24hMm ?? null, rain72hMm: live?.rain72hMm ?? null,
    dailyDates: series?.dates ?? [], dailyDischargeM3s: series?.discharge ?? [], dailyRainMm: series?.rain ?? [],
    latestSentinel1: s1.data?.features?.[0] ? scene(s1.data.features[0], false) : null, latestSentinel2: s2.data?.features?.[0] ? scene(s2.data.features[0], true) : null };
  districtCache.set(district.id, { data: snapshot, expiresAt: Date.now() + (snapshot.currentDischargeM3s === null ? 60000 : CACHE_TTL_MS) });
  return snapshot;
}
export function getCachedTelemetryFlag() {
  const fresh = cachedSummary && cachedSummary.expiresAt > Date.now();
  return { openFloodConnected: Boolean(fresh && cachedSummary?.data.openFloodAvailable), openStacConnected: Boolean(fresh && cachedSummary?.data.openStacAvailable) };
}
