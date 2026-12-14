import type { ClimateHealthReport, DataSourceHealth, DistrictRecord, PredictionSource } from '../src/types';
import { getLiveTelemetrySummary } from './liveTelemetry';
import { dateOffset, finite, utcDate } from './predictionMath';
import { getSatelliteBackendHealth } from './satelliteBackend';
import { getLastEvaluation, MODEL_ARCHITECTURE, MODEL_VERSION } from './modelMetadata';

export interface AlignedClimateSeriesRow {
  date: string;
  precipitationMm: number | null;
  temperatureC: number | null;
  windKmh: number | null;
  dischargeM3s: number | null;
}
export interface DistrictClimateDataset {
  districtId: string;
  fetchedAt: string;
  mode: 'live' | 'demo';
  originDate: string;
  era5Status: 'REAL' | 'UNAVAILABLE';
  glofasStatus: 'REAL' | 'UNAVAILABLE';
  gfsStatus: 'REAL' | 'UNAVAILABLE';
  sources: PredictionSource[];
  archivedForecastRain?: Record<string, Array<number | null>>;
  historyRows: AlignedClimateSeriesRow[];
  forecastRows: Array<{ date: string; gfsRainMm: number | null; glofasMeanM3s: number | null; glofasMaxM3s: number | null; tempMaxC: number | null }>;
  missingDaysCount: number;
}
const HEALTH_CACHE_TTL_MS = 5 * 60 * 1000;
const DATASET_CACHE_TTL_MS = 20 * 60 * 1000;
let cachedHealth: { expiresAt: number; data: ClimateHealthReport } | null = null;
const datasetCache = new Map<string, { expiresAt: number; data: DistrictClimateDataset }>();
const datasetRequests = new Map<string, Promise<DistrictClimateDataset>>();
function isoDateOffset(offset: number) { return dateOffset(utcDate(), offset); }

async function timedFetchJson<T>(url: string, timeoutMs = 10000): Promise<{ ok: boolean; latencyMs: number; data: T | null; error?: string }> {
  const start = Date.now();
  let error = 'Source unavailable';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (response.ok) return { ok: true, latencyMs: Date.now() - start, data: await response.json() as T };
      error = `HTTP ${response.status}`;
      if (response.status !== 429 && response.status < 500) break;
    } catch (failure) {
      const cause = failure instanceof Error ? failure.cause as { code?: unknown } | undefined : undefined;
      error = typeof cause?.code === 'string' ? cause.code : failure instanceof Error ? failure.name : 'Network error';
    }
    if (!attempt) await new Promise(resolve => setTimeout(resolve, 250));
  }
  return { ok: false, latencyMs: Date.now() - start, data: null, error };
}
interface DailyResponse { hourly?: { time?: string[]; [key: string]: unknown }; daily?: { time?: string[]; [key: string]: unknown } }
type Era5Response = DailyResponse;
type GfsResponse = DailyResponse;
function normalizeClimateResponse(response: { ok: boolean; data: DailyResponse | null; error?: string }, hourly = false) {
  const block = hourly ? response.data?.hourly : response.data?.daily;
  const times = block?.time;
  const valid = Array.isArray(times) && times.length > 0 && times.every(time => typeof time === 'string' && (hourly ? /^\d{4}-\d{2}-\d{2}T\d{2}:00$/ : /^\d{4}-\d{2}-\d{2}$/).test(time) && Number.isFinite(Date.parse(hourly ? time + 'Z' : time)));
  if (!valid) { response.data = null; response.ok = false; response.error ??= 'Invalid or empty source time axis'; }
}
function values(data: DailyResponse | null, key: string): Array<number | null> {
  const raw = data?.daily?.[key];
  return Array.isArray(raw) ? raw.map(value => finite(value) && value >= 0 ? value : null) : [];
}
function sourceRecord(id: string, name: string, kind: PredictionSource['kind'], response: Awaited<ReturnType<typeof timedFetchJson<DailyResponse>>>, field: string, required = 1): PredictionSource {
  const dates = response.data?.daily?.time ?? [];
  const valid = values(response.data, field).slice(0, dates.length).filter(finite).length;
  const available = response.ok && valid >= required;
  return { id, name, kind, status: available ? 'REAL' : 'UNAVAILABLE', fetchedAt: new Date().toISOString(),
    latencyMs: response.latencyMs, coverageStart: dates[0] ?? null, coverageEnd: dates.at(-1) ?? null,
    missingValues: Math.max(0, dates.length - valid), error: available ? null : response.error ?? 'Insufficient valid values' };
}

export function createDemoClimateDataset(district: DistrictRecord, today = utcDate()): DistrictClimateDataset {
  const originDate = dateOffset(today, -1);
  const historyRows = Array.from({ length: 1095 }, (_, index) => {
    const rain = Math.max(0, 8 + 10 * Math.sin(index / 13) + 7 * Math.sin(index / 47));
    return { date: dateOffset(originDate, index - 1094), precipitationMm: rain,
      dischargeM3s: 140 + 70 * Math.sin(index / 47) + rain * 3, temperatureC: null, windKmh: null };
  });
  return { districtId: district.id, mode: 'demo', originDate, fetchedAt: new Date().toISOString(),
    era5Status: 'UNAVAILABLE', glofasStatus: 'UNAVAILABLE', gfsStatus: 'UNAVAILABLE', missingDaysCount: 0,
    sources: [{ id: 'synthetic-demo', name: 'Deterministic synthetic demonstration', kind: 'synthetic', status: 'DEMO', fetchedAt: new Date().toISOString(), latencyMs: null, coverageStart: historyRows[0].date, coverageEnd: originDate, missingValues: 0, error: null }],
    historyRows, forecastRows: [1, 2, 3].map(day => ({ date: dateOffset(originDate, day), gfsRainMm: 12, glofasMeanM3s: null, glofasMaxM3s: null, tempMaxC: null })) };
}

async function loadDistrictDataset(district: DistrictRecord): Promise<DistrictClimateDataset> {
  const today = utcDate(), originDate = dateOffset(today, -1), start = dateOffset(today, -1095);
  const location = `latitude=${district.lat}&longitude=${district.lng}`;
  // Explicit ERA5 selection; all training/forecast daily intervals use UTC.
  const [era, gfs, flood, forecastArchive] = await Promise.all([
    timedFetchJson<DailyResponse>(`https://archive-api.open-meteo.com/v1/archive?${location}&start_date=${start}&end_date=${dateOffset(today, -6)}&daily=precipitation_sum,temperature_2m_mean,wind_speed_10m_max&models=era5&timezone=GMT`),
    timedFetchJson<DailyResponse>(`https://api.open-meteo.com/v1/forecast?models=gfs_global&${location}&daily=precipitation_sum,temperature_2m_max,wind_speed_10m_max&past_days=7&forecast_days=4&timezone=GMT`),
    timedFetchJson<DailyResponse>(`https://flood-api.open-meteo.com/v1/flood?${location}&start_date=${start}&end_date=${dateOffset(today, 3)}&daily=river_discharge,river_discharge_mean,river_discharge_max&timezone=GMT`),
    timedFetchJson<DailyResponse>(`https://previous-runs-api.open-meteo.com/v1/forecast?${location}&start_date=${dateOffset(start, Math.floor(1095 * .6) - 3)}&end_date=${originDate}&hourly=precipitation_previous_day1,precipitation_previous_day2,precipitation_previous_day3&models=gfs_global&timezone=GMT`),
  ]);
  for (const response of [era, gfs, flood]) normalizeClimateResponse(response);
  normalizeClimateResponse(forecastArchive, true);
  const weather = new Map<string, { rain: number | null; temp: number | null; wind: number | null }>();
  for (const response of [era, gfs]) {
    const rains = values(response.data, 'precipitation_sum');
    const temperatures = response.data?.daily?.[response === era ? 'temperature_2m_mean' : 'temperature_2m_max'];
    const winds = values(response.data, 'wind_speed_10m_max');
    (response.data?.daily?.time ?? []).forEach((date, index) => {
      if (date > originDate) return;
      const prior = weather.get(date);
      const temp = Array.isArray(temperatures) && finite(temperatures[index]) ? temperatures[index] : null;
      weather.set(date, { rain: prior?.rain ?? rains[index] ?? null, temp: prior?.temp ?? temp, wind: prior?.wind ?? winds[index] ?? null });
    });
  }
  const discharge = new Map<string, { flow: number | null; mean: number | null; max: number | null }>();
  const flows = values(flood.data, 'river_discharge'), means = values(flood.data, 'river_discharge_mean'), maxima = values(flood.data, 'river_discharge_max');
  (flood.data?.daily?.time ?? []).forEach((date, index) => discharge.set(date, { flow: flows[index] ?? null, mean: means[index] ?? null, max: maxima[index] ?? null }));
  // Materialize every expected day. Entire missing dates must not disappear.
  const historyRows = Array.from({ length: 1095 }, (_, index) => {
    const date = dateOffset(start, index), w = weather.get(date);
    return { date, precipitationMm: w?.rain ?? null, temperatureC: w?.temp ?? null, windKmh: w?.wind ?? null, dischargeM3s: discharge.get(date)?.flow ?? null };
  });
  const futureRain = new Map<string, number | null>();
  const rain = values(gfs.data, 'precipitation_sum');
  (gfs.data?.daily?.time ?? []).forEach((date, index) => futureRain.set(date, rain[index] ?? null));
  const archivedForecastRain: Record<string, Array<number | null>> = {};
  const hourly = forecastArchive.data?.hourly;
  const hourlyTimes = hourly?.time ?? [];
  const archiveDays = new Map<string, Array<Array<number | null>>>();
  const archiveHours = new Map<string, Set<string>>();
  hourlyTimes.forEach((time, index) => {
    const date = time.slice(0, 10), day = archiveDays.get(date) ?? [[], [], []];
    for (let horizon = 1; horizon <= 3; horizon++) {
      const values = hourly?.[`precipitation_previous_day${horizon}`];
      const value = Array.isArray(values) ? values[index] : null;
      day[horizon - 1].push(finite(value) && value >= 0 ? value : null);
    }
    archiveDays.set(date, day);
    const hours = archiveHours.get(date) ?? new Set<string>(); hours.add(time); archiveHours.set(date, hours);
  });
  for (const [date, day] of archiveDays) archivedForecastRain[date] = day.map(hours => hours.length === 24 && archiveHours.get(date)?.size === 24 && hours.every(finite) ? hours.reduce<number>((sum, value) => sum + value!, 0) : null);
  const archiveDates = Object.keys(archivedForecastRain).sort();
  const validArchiveDays = Object.values(archivedForecastRain).filter(day => day.every(finite)).length;
  const sources: PredictionSource[] = [sourceRecord('era5', 'Copernicus ERA5 via Open-Meteo (reanalysis)', 'reanalysis', era, 'precipitation_sum', 180),
    sourceRecord('glofas', 'GloFAS via Open-Meteo (modeled discharge)', 'modeled-hydrology', flood, 'river_discharge', 180),
    sourceRecord('gfs', 'NOAA GFS via Open-Meteo (forecast)', 'forecast', gfs, 'precipitation_sum', 3),
    { id: 'gfs-archive', name: 'Archived GFS fixed-lead forecasts via Open-Meteo', kind: 'forecast-archive', status: forecastArchive.ok && validArchiveDays >= 180 ? 'REAL' : 'UNAVAILABLE', fetchedAt: new Date().toISOString(), latencyMs: forecastArchive.latencyMs,
      coverageStart: archiveDates[0] ?? null, coverageEnd: archiveDates.at(-1) ?? null, missingValues: Math.max(0, archiveDates.length - validArchiveDays), error: forecastArchive.ok && validArchiveDays >= 180 ? null : forecastArchive.error ?? 'Insufficient complete forecast-archive days' }];
  const forecastRows = [1, 2, 3].map(day => { const date = dateOffset(originDate, day), d = discharge.get(date); return { date, gfsRainMm: futureRain.get(date) ?? null, glofasMeanM3s: d?.mean ?? null, glofasMaxM3s: d?.max ?? null, tempMaxC: null }; });
  if (forecastRows.some(row => row.gfsRainMm === null)) { sources[2].status = 'UNAVAILABLE'; sources[2].error ??= 'Incomplete three-day rainfall forecast'; }
  return { districtId: district.id, mode: 'live', originDate, fetchedAt: new Date().toISOString(),
    era5Status: sources[0].status === 'REAL' ? 'REAL' : 'UNAVAILABLE', glofasStatus: sources[1].status === 'REAL' ? 'REAL' : 'UNAVAILABLE', gfsStatus: sources[2].status === 'REAL' ? 'REAL' : 'UNAVAILABLE', sources,
    archivedForecastRain, historyRows, missingDaysCount: historyRows.filter(row => row.precipitationMm === null || row.dischargeM3s === null).length,
    forecastRows };
}
export async function fetchDistrictClimateDataset(district: DistrictRecord): Promise<DistrictClimateDataset> {
  const cached = datasetCache.get(district.id);
  if (cached && cached.expiresAt > Date.now() && cached.data.originDate === isoDateOffset(-1)) return cached.data;
  const pending = datasetRequests.get(district.id);
  if (pending) return pending;
  const request = loadDistrictDataset(district).then(data => {
    const healthy = data.sources.every(source => source.status === 'REAL');
    datasetCache.set(district.id, { data, expiresAt: Date.now() + (healthy ? DATASET_CACHE_TTL_MS : 60000) });
    return data;
  }).finally(() => datasetRequests.delete(district.id));
  datasetRequests.set(district.id, request);
  return request;
}

export async function getClimateHealthReport(force = false): Promise<ClimateHealthReport> {
  if (!force && cachedHealth && cachedHealth.expiresAt > Date.now()) {
    return cachedHealth.data;
  }

  const now = new Date().toISOString();
  const eraTestStart = isoDateOffset(-14);
  const eraTestEnd = isoDateOffset(-7);

  const [telemetry, eraProbe, gfsProbe, owmProbe, satelliteHealth] = await Promise.all([
    getLiveTelemetrySummary(force).catch(() => null),
    timedFetchJson<Era5Response>(
      `https://archive-api.open-meteo.com/v1/archive?latitude=25.0658&longitude=91.395&start_date=${eraTestStart}&end_date=${eraTestEnd}&daily=precipitation_sum&models=era5&timezone=GMT`
    ),
    timedFetchJson<GfsResponse>(
      `https://api.open-meteo.com/v1/forecast?models=gfs_global&latitude=25.0658&longitude=91.395&daily=precipitation_sum&forecast_days=3&timezone=GMT`
    ),
    process.env.OPENWEATHERMAP_API_KEY?.trim()
      ? timedFetchJson<Record<string, unknown>>(
          `https://api.openweathermap.org/data/2.5/weather?lat=23.81&lon=90.41&appid=${process.env.OPENWEATHERMAP_API_KEY.trim()}`
        )
      : Promise.resolve({ ok: false, latencyMs: 0, data: null, error: 'Key not configured' }),
    getSatelliteBackendHealth(),
  ]);

  eraProbe.ok = eraProbe.ok && values(eraProbe.data, 'precipitation_sum').some(finite);
  gfsProbe.ok = gfsProbe.ok && values(gfsProbe.data, 'precipitation_sum').some(finite);
  const owmConfigured = Boolean(process.env.OPENWEATHERMAP_API_KEY?.trim());

  const latestDataset = [...datasetCache.values()].filter(entry => entry.expiresAt > Date.now()).sort((a, b) => Date.parse(b.data.fetchedAt) - Date.parse(a.data.fetchedAt))[0]?.data;
  const archiveSource = latestDataset?.sources.find(source => source.id === 'gfs-archive');
  const sources: DataSourceHealth[] = [
    {
      id: 'open-meteo-weather',
      name: 'Open-Meteo Weather & Elevation (64 Districts)',
      nameBn: 'ওপেন-মেটিও আবহাওয়া ও উচ্চতা (৬৪ জেলা)',
      category: 'Weather',
      status: telemetry?.openWeatherAvailable ? 'REAL' : 'UNAVAILABLE',
      configured: true,
      connected: Boolean(telemetry?.openWeatherAvailable),
      latencyMs: telemetry?.sourceHealth?.weather?.latencyMs ?? null,
      lastUpdated: telemetry?.fetchedAt ?? now,
      details: telemetry?.openWeatherAvailable
        ? `${telemetry.districtsLive.filter(d => d.temperatureC !== null && d.rain24hMm !== null).length}/64 district model points have valid weather; these are not station observations`
        : 'Feed unreachable or timed out',
    },
    {
      id: 'copernicus-glofas',
      name: 'Copernicus GloFAS v4 River Discharge',
      nameBn: 'কোপারনিকাস গ্লোফাস নদী প্রবাহ (v4)',
      category: 'Hydrology',
      status: telemetry?.openFloodAvailable ? 'REAL' : 'UNAVAILABLE',
      configured: true,
      connected: Boolean(telemetry?.openFloodAvailable),
      latencyMs: telemetry?.sourceHealth?.glofas?.latencyMs ?? null,
      lastUpdated: telemetry?.fetchedAt ?? now,
      details: telemetry?.openFloodAvailable
        ? 'Modeled river discharge at district grid points; reference is the preceding 30 days, not an ensemble mean'
        : 'GloFAS endpoint unreachable',
    },
    {
      id: 'copernicus-era5',
      name: 'Copernicus ERA5 Reanalysis Archive',
      nameBn: 'কোপারনিকাস ERA5 ঐতিহাসিক রি-অ্যানালাইসিস',
      category: 'Reanalysis',
      status: eraProbe.ok ? 'REAL' : 'UNAVAILABLE',
      configured: true,
      connected: eraProbe.ok,
      latencyMs: eraProbe.latencyMs,
      lastUpdated: now,
      details: eraProbe.ok
        ? 'ERA5 precipitation probe returned valid values; each forecast validates its full dataset separately'
        : `ERA5 check failed: ${eraProbe.error ?? 'error'}`,
    },
    {
      id: 'noaa-gfs',
      name: 'NOAA GFS Global Forecast System',
      nameBn: 'NOAA GFS বৈশ্বিক পূর্বাভাস সিস্টেম',
      category: 'Forecast',
      status: gfsProbe.ok ? 'REAL' : 'UNAVAILABLE',
      configured: true,
      connected: gfsProbe.ok,
      latencyMs: gfsProbe.latencyMs,
      lastUpdated: now,
      details: gfsProbe.ok
        ? 'GFS precipitation probe returned valid values; forecast provenance is reported per prediction'
        : `NOAA GFS failed: ${gfsProbe.error ?? 'error'}`,
    },
    {
      id: 'planetary-computer-s1',
      name: 'Microsoft Planetary Computer (Sentinel-1 RTC)',
      nameBn: 'মাইক্রোসফট প্ল্যানেটারি কম্পিউটার Sentinel-1 SAR',
      category: 'Satellite',
      status: (telemetry?.sentinel1Scenes?.length ?? 0) > 0 ? 'REAL' : 'UNAVAILABLE',
      configured: true,
      connected: (telemetry?.sentinel1Scenes?.length ?? 0) > 0,
      latencyMs: telemetry?.sourceHealth?.sentinel1?.latencyMs ?? null,
      lastUpdated: telemetry?.fetchedAt ?? now,
      details:
        (telemetry?.sentinel1Scenes?.length ?? 0) > 0
          ? `Latest SAR pass: ${telemetry?.sentinel1Scenes[0]?.id}`
          : 'STAC catalog unavailable',
    },
    {
      id: 'element84-s2',
      name: 'Element84 Earth Search (Sentinel-2 L2A)',
      nameBn: 'এলিমেন্ট৮৪ আর্থ সার্চ Sentinel-2 অপটিক্যাল',
      category: 'Satellite',
      status: (telemetry?.sentinel2Scenes?.length ?? 0) > 0 ? 'REAL' : 'UNAVAILABLE',
      configured: true,
      connected: (telemetry?.sentinel2Scenes?.length ?? 0) > 0,
      latencyMs: telemetry?.sourceHealth?.sentinel2?.latencyMs ?? null,
      lastUpdated: telemetry?.fetchedAt ?? now,
      details:
        (telemetry?.sentinel2Scenes?.length ?? 0) > 0
          ? `Latest optical pass: ${telemetry?.sentinel2Scenes[0]?.id}`
          : 'STAC catalog unavailable',
    },
    {
      id: 'nasa-eonet',
      name: 'NASA EONET Global Hazard Feed',
      nameBn: 'নাসা EONET বৈশ্বিক দুর্যোগ ফিড',
      category: 'Disasters',
      status: telemetry?.eonetAvailable ? 'REAL' : 'UNAVAILABLE',
      configured: true,
      connected: Boolean(telemetry?.eonetAvailable),
      latencyMs: telemetry?.sourceHealth?.eonet?.latencyMs ?? null,
      lastUpdated: telemetry?.fetchedAt ?? now,
      details: `${telemetry?.eonetFloodEvents?.length ?? 0} open flood/storm hazard events`,
    },
    {
      id: 'openweathermap-optional',
      name: 'OpenWeatherMap (Optional Adapter)',
      nameBn: 'ওপেন-ওয়েদার-ম্যাপ (ঐচ্ছিক কী অ্যাডাপ্টার)',
      category: 'Weather',
      status: owmConfigured && owmProbe.ok ? 'REAL' : 'UNAVAILABLE',
      configured: owmConfigured,
      connected: owmConfigured && owmProbe.ok,
      latencyMs: owmConfigured ? owmProbe.latencyMs : null,
      lastUpdated: now,
      details: owmConfigured
        ? owmProbe.ok
          ? 'Configured & healthy'
          : 'Key set but probe failed'
        : 'Not configured (Open-Meteo + NOAA GFS active with zero keys)',
      optionalEnvVar: 'OPENWEATHERMAP_API_KEY',
    },
    {
      id: 'gfs-forecast-archive', name: 'Archived GFS fixed-lead rainfall forecasts', nameBn: 'GFS-এর সংরক্ষিত পূর্বাভাস (মূল্যায়নের জন্য)', category: 'Forecast',
      status: archiveSource?.status === 'REAL' ? 'REAL' : 'UNAVAILABLE', configured: true, connected: archiveSource?.status === 'REAL',
      latencyMs: archiveSource?.latencyMs ?? null, lastUpdated: archiveSource?.fetchedAt ?? now,
      details: archiveSource ? `${latestDataset!.districtId}: ${archiveSource.coverageStart} to ${archiveSource.coverageEnd}; ${archiveSource.error ?? 'complete archive values validated'}` : 'Not yet checked: each district forecast validates its archive before publishing evaluation scores.',
    },
    {
      id: 'gee-cds-optional',
      name: 'Google Earth Engine / Copernicus CDS Pixel Mask',
      nameBn: 'গুগল আর্থ ইঞ্জিন / CDS (ঐচ্ছিক পিক্সেল মাস্ক)',
      category: 'Satellite',
      status: satelliteHealth.connected ? 'REAL' : 'UNAVAILABLE',
      configured: satelliteHealth.configured,
      connected: satelliteHealth.connected,
      latencyMs: satelliteHealth.latencyMs,
      lastUpdated: now,
      details: satelliteHealth.note + '; reference map/exposure layers remain DEMO until an actual processing result is published.',
      optionalEnvVar: 'FASTAPI_BACKEND_URL',
    },
  ];

  const connectedCount = sources.filter((s) => s.connected).length;
  const nullWeatherCount = (telemetry?.districtsLive ?? []).filter(
    (d) => d.rain24hMm === null || d.currentDischargeM3s === null
  ).length;
  const missingDataRatePct =
    (telemetry?.districtsLive?.length ?? 0) > 0
      ? Number(((nullWeatherCount / telemetry!.districtsLive.length) * 100).toFixed(1))
      : null;

  const report: ClimateHealthReport = {
    checkedAt: now,
    activeMode: 'DEMO',
    totalSources: sources.length,
    connectedCount,
    missingDataRatePct,
    sources,
    modelStatus: {
      version: MODEL_VERSION,
      architecture: MODEL_ARCHITECTURE,
      splitSummary: '60% Train / 15% Validation / 10% Calibration / 15% Test; fixed-lead archived-weather hindcast',
      lastEvaluatedAt: getLastEvaluation(),
    },
  };

  cachedHealth = {
    expiresAt: Date.now() + HEALTH_CACHE_TTL_MS,
    data: report,
  };

  return report;
}
