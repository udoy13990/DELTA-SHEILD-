import { DIVISIONS, RAW_64_DISTRICTS } from '../src/data/bangladeshGeo';
import { getDistrictDetails64 } from '../src/data/districtProfiles64';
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

// Upstream Cherrapunji / Meghalaya gauge coordinates (primary flash-flood trigger for Sylhet)
const CHERRAPUNJI_LAT = 25.2702;
const CHERRAPUNJI_LNG = 91.7323;

const CACHE_TTL_MS = 10 * 60 * 1000;
let cachedSummary: { expiresAt: number; data: LiveTelemetrySummary } | null = null;
let cachedElevations: number[] | null = null;
const districtCache = new Map<string, { expiresAt: number; data: DistrictLiveSnapshot }>();

export function weatherCodeToBn(code: number | null): string {
  if (code === null || Number.isNaN(code)) return 'তথ্য লোড হচ্ছে';
  if (code === 0) return 'পরিষ্কার আকাশ';
  if (code === 1 || code === 2) return 'আংশিক মেঘলা';
  if (code === 3) return 'মেঘলা আকাশ';
  if (code === 45 || code === 48) return 'কুয়াশাচ্ছন্ন';
  if (code >= 51 && code <= 57) return 'গুঁড়ি গুঁড়ি বৃষ্টি';
  if (code >= 61 && code <= 63) return 'হালকা-মাঝারি বৃষ্টি';
  if (code >= 65 && code <= 67) return 'ভারী বর্ষণ';
  if (code >= 80 && code <= 82) return 'বজ্রসহ দমকা বৃষ্টি';
  if (code >= 95) return 'বজ্রঝড় ও ভারী বৃষ্টি';
  return 'স্বাভাবিক আবহাওয়া';
}

function classifyDischargeSignal(
  current: number | null,
  meanBaseline: number | null,
  peakForecast: number | null
): { ratio: number | null; signal: 'Normal' | 'Elevated' | 'High Watch' } {
  if (current === null || meanBaseline === null || meanBaseline <= 0) {
    return { ratio: null, signal: 'Normal' };
  }
  const effectiveMax = Math.max(current, peakForecast ?? current);
  const ratio = Number((effectiveMax / Math.max(meanBaseline, 1)).toFixed(2));
  if (ratio >= 1.8 && effectiveMax >= 50) {
    return { ratio, signal: 'High Watch' };
  }
  if (ratio >= 1.3 && effectiveMax >= 25) {
    return { ratio, signal: 'Elevated' };
  }
  return { ratio, signal: 'Normal' };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6500): Promise<T | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

interface OpenMeteoFloodResponseItem {
  latitude: number;
  longitude: number;
  daily?: {
    time?: string[];
    river_discharge?: Array<number | null>;
    river_discharge_mean?: Array<number | null>;
    river_discharge_max?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponseItem {
  current?: {
    temperature_2m?: number | null;
    relative_humidity_2m?: number | null;
    precipitation?: number | null;
    wind_speed_10m?: number | null;
    weather_code?: number | null;
  };
  daily?: {
    time?: string[];
    precipitation_sum?: Array<number | null>;
  };
}

interface OpenMeteoElevationResponse {
  elevation?: number[];
}

interface StacFeature {
  id: string;
  bbox?: number[];
  properties?: {
    datetime?: string;
    'sat:orbit_state'?: string;
    'eo:cloud_cover'?: number;
  };
  assets?: {
    rendered_preview?: { href?: string };
    thumbnail?: { href?: string };
  };
}

interface StacSearchResponse {
  features?: StacFeature[];
}

interface EonetResponse {
  events?: Array<{
    id: string;
    title: string;
    link: string;
    categories?: Array<{ title: string }>;
    geometry?: Array<{ date: string; coordinates?: number[] }>;
  }>;
}

export async function getLiveTelemetrySummary(forceRefresh = false): Promise<LiveTelemetrySummary> {
  if (!forceRefresh && cachedSummary && cachedSummary.expiresAt > Date.now()) {
    return cachedSummary.data;
  }

  const allLats = RAW_64_DISTRICTS.map((d) => d.lat).join(',');
  const allLngs = RAW_64_DISTRICTS.map((d) => d.lng).join(',');

  // Append upstream Cherrapunji coordinates as 65th point in weather batch
  const weatherLats = `${allLats},${CHERRAPUNJI_LAT}`;
  const weatherLngs = `${allLngs},${CHERRAPUNJI_LNG}`;

  const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${allLats}&longitude=${allLngs}&daily=river_discharge,river_discharge_mean,river_discharge_max&past_days=3&forecast_days=7`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${weatherLats}&longitude=${weatherLngs}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=precipitation_sum&past_days=3&forecast_days=3&timezone=Asia/Dhaka`;
  const elevationUrl = `https://api.open-meteo.com/v1/elevation?latitude=${allLats}&longitude=${allLngs}`;
  const s1Url = `https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=sentinel-1-rtc&bbox=88.0,20.6,92.7,26.6&limit=6`;
  const s2Url = `https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&bbox=88.0,20.6,92.7,26.6&limit=4`;
  const eonetUrl = `https://eonet.gsfc.nasa.gov/api/v3/events?category=floods,severeStorms&status=open&limit=6`;

  const [floodRaw, weatherRaw, elevationRaw, s1Raw, s2Raw, eonetRaw] = await Promise.all([
    fetchJsonWithTimeout<OpenMeteoFloodResponseItem | OpenMeteoFloodResponseItem[]>(floodUrl),
    fetchJsonWithTimeout<OpenMeteoWeatherResponseItem | OpenMeteoWeatherResponseItem[]>(weatherUrl),
    cachedElevations
      ? Promise.resolve<OpenMeteoElevationResponse>({ elevation: cachedElevations })
      : fetchJsonWithTimeout<OpenMeteoElevationResponse>(elevationUrl),
    fetchJsonWithTimeout<StacSearchResponse>(s1Url),
    fetchJsonWithTimeout<StacSearchResponse>(s2Url),
    fetchJsonWithTimeout<EonetResponse>(eonetUrl),
  ]);

  const floodArr = Array.isArray(floodRaw) ? floodRaw : floodRaw ? [floodRaw] : [];
  const weatherArr = Array.isArray(weatherRaw) ? weatherRaw : weatherRaw ? [weatherRaw] : [];
  if (elevationRaw?.elevation && elevationRaw.elevation.length === RAW_64_DISTRICTS.length) {
    cachedElevations = elevationRaw.elevation;
  }
  const elevArr = cachedElevations ?? elevationRaw?.elevation ?? [];

  const divLookup = new Map(DIVISIONS.map((d) => [d.id, d.nameBn]));

  const districtsLive: LiveDistrictTelemetry[] = RAW_64_DISTRICTS.map((dist, idx) => {
    const f = floodArr[idx]?.daily;
    const w = weatherArr[idx];
    const wDaily = w?.daily;
    const wCurr = w?.current;

    const disch = (f?.river_discharge ?? []).map((v) => (typeof v === 'number' ? v : 0));
    const means = (f?.river_discharge_mean ?? []).filter((v): v is number => typeof v === 'number');
    const todayIdx = Math.min(3, Math.max(0, disch.length - 1));

    const currentDischargeM3s = disch.length > 0 ? Number(disch[todayIdx].toFixed(2)) : null;
    const meanBaselineM3s =
      means.length > 0 ? Number((means.reduce((a, b) => a + b, 0) / means.length).toFixed(2)) : null;
    const sevenDayPeakM3s = disch.length > 0 ? Number(Math.max(...disch).toFixed(2)) : null;

    const { ratio, signal } = classifyDischargeSignal(
      currentDischargeM3s,
      meanBaselineM3s,
      sevenDayPeakM3s
    );

    const rainArr = (wDaily?.precipitation_sum ?? []).map((v) => (typeof v === 'number' ? v : 0));
    const rain24hMm = rainArr.length > 3 ? Number(rainArr[3].toFixed(1)) : null;
    const rain72hMm =
      rainArr.length >= 4 ? Number((rainArr[1] + rainArr[2] + rainArr[3]).toFixed(1)) : null;
    const forecastRain3dMm =
      rainArr.length >= 7
        ? Number((rainArr[4] + rainArr[5] + rainArr[6]).toFixed(1))
        : rainArr.length >= 5
          ? Number(rainArr.slice(4).reduce((a, b) => a + b, 0).toFixed(1))
          : null;

    const weatherCode =
      typeof wCurr?.weather_code === 'number' ? Math.round(wCurr.weather_code) : null;

    return {
      districtId: dist.id,
      nameBn: dist.nameBn,
      nameEn: dist.nameEn,
      divisionBn: divLookup.get(dist.divisionId) ?? dist.divisionId,
      temperatureC:
        typeof wCurr?.temperature_2m === 'number' ? Number(wCurr.temperature_2m.toFixed(1)) : null,
      humidityPct:
        typeof wCurr?.relative_humidity_2m === 'number'
          ? Math.round(wCurr.relative_humidity_2m)
          : null,
      windSpeedKmh:
        typeof wCurr?.wind_speed_10m === 'number' ? Number(wCurr.wind_speed_10m.toFixed(1)) : null,
      weatherCode,
      weatherLabelBn: weatherCodeToBn(weatherCode),
      rain24hMm,
      rain72hMm,
      forecastRain3dMm,
      elevationM: typeof elevArr[idx] === 'number' ? Number(elevArr[idx].toFixed(1)) : null,
      currentDischargeM3s,
      meanBaselineM3s,
      sevenDayPeakM3s,
      dischargeRatio: ratio,
      signalLevel: signal,
    };
  });

  const districtIndexById = new Map(RAW_64_DISTRICTS.map((d, i) => [d.id, i]));

  const stations: LiveRiverStation[] = BANGLADESH_STATIONS.map((meta) => {
    const idx = districtIndexById.get(meta.districtId) ?? 0;
    const f = floodArr[idx]?.daily;
    const w = weatherArr[idx]?.daily;
    const liveDist = districtsLive[idx];

    const dates = f?.time ?? [];
    const disch = (f?.river_discharge ?? []).map((v) => (typeof v === 'number' ? v : 0));
    const maxForecastArr = (f?.river_discharge_max ?? []).filter(
      (v): v is number => typeof v === 'number'
    );
    const maxForecast =
      maxForecastArr.length > 0
        ? Number(Math.max(...maxForecastArr).toFixed(2))
        : liveDist?.sevenDayPeakM3s ?? null;

    const rainArr = (w?.precipitation_sum ?? []).map((v) => (typeof v === 'number' ? v : 0));
    const rainToday = rainArr.length > 3 ? Number(rainArr[3].toFixed(1)) : null;
    const rain72h =
      rainArr.length >= 4 ? Number((rainArr[1] + rainArr[2] + rainArr[3]).toFixed(1)) : null;

    return {
      id: meta.id,
      districtId: meta.districtId,
      riverName: meta.riverName,
      riverNameBn: meta.riverNameBn,
      lat: meta.lat,
      lng: meta.lng,
      currentDischargeM3s: liveDist?.currentDischargeM3s ?? null,
      meanForecastM3s: liveDist?.meanBaselineM3s ?? null,
      maxForecastM3s: maxForecast,
      sevenDayPeakM3s: liveDist?.sevenDayPeakM3s ?? null,
      dischargeRatio: liveDist?.dischargeRatio ?? null,
      signalLevel: liveDist?.signalLevel ?? 'Normal',
      rain24hMm: rainToday,
      rain72hMm: rain72h,
      dailyDates: dates,
      dailyDischargeM3s: disch.map((v) => Number(v.toFixed(1))),
    };
  });

  // Upstream Cherrapunji station (65th entry in weatherArr)
  const cherraWeather = weatherArr[RAW_64_DISTRICTS.length]?.daily;
  const cherraRain = (cherraWeather?.precipitation_sum ?? []).map((v) =>
    typeof v === 'number' ? v : 0
  );
  const upstreamMeghalayaRain24hMm =
    cherraRain.length > 3 ? Number(cherraRain[3].toFixed(1)) : null;
  const upstreamMeghalayaRain72hMm =
    cherraRain.length >= 4
      ? Number((cherraRain[1] + cherraRain[2] + cherraRain[3]).toFixed(1))
      : null;

  const sentinel1Scenes: LiveSatelliteScene[] = (s1Raw?.features ?? []).map((feat) => ({
    id: feat.id,
    collection: 'sentinel-1-rtc',
    mission: 'Sentinel-1 SAR',
    datetime: feat.properties?.datetime ?? '',
    orbitState: feat.properties?.['sat:orbit_state'],
    previewUrl: feat.assets?.rendered_preview?.href,
    bbox: feat.bbox ?? [88.0, 20.6, 92.7, 26.6],
    sourceProvider: 'Microsoft Planetary Computer STAC',
  }));

  const sentinel2Scenes: LiveSatelliteScene[] = (s2Raw?.features ?? []).map((feat) => ({
    id: feat.id,
    collection: 'sentinel-2-l2a',
    mission: 'Sentinel-2 Optical',
    datetime: feat.properties?.datetime ?? '',
    cloudCoverPercent:
      typeof feat.properties?.['eo:cloud_cover'] === 'number'
        ? Number(feat.properties['eo:cloud_cover'].toFixed(1))
        : null,
    previewUrl: feat.assets?.thumbnail?.href,
    bbox: feat.bbox ?? [88.0, 20.6, 92.7, 26.6],
    sourceProvider: 'Element84 Earth Search STAC',
  }));

  const eonetFloodEvents: LiveEonetEvent[] = (eonetRaw?.events ?? []).map((ev) => {
    const latestGeo = ev.geometry?.[ev.geometry.length - 1];
    return {
      id: ev.id,
      title: ev.title,
      category: ev.categories?.[0]?.title ?? 'Flood',
      date: latestGeo?.date ?? '',
      lng: latestGeo?.coordinates?.[0],
      lat: latestGeo?.coordinates?.[1],
      link: ev.link,
    };
  });

  const summary: LiveTelemetrySummary = {
    fetchedAt: new Date().toISOString(),
    openFloodAvailable: floodArr.length > 0,
    openWeatherAvailable: weatherArr.length > 0,
    openStacAvailable: sentinel1Scenes.length > 0 || sentinel2Scenes.length > 0,
    upstreamMeghalayaRain24hMm,
    upstreamMeghalayaRain72hMm,
    stations,
    districtsLive,
    sentinel1Scenes,
    sentinel2Scenes,
    eonetFloodEvents,
  };

  cachedSummary = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: summary,
  };

  return summary;
}

export async function getDistrictLiveSnapshot(
  district: DistrictRecord
): Promise<DistrictLiveSnapshot> {
  const cached = districtCache.get(district.id);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const bbox = `${(district.lng - 0.35).toFixed(3)},${(district.lat - 0.35).toFixed(3)},${(
    district.lng + 0.35
  ).toFixed(3)},${(district.lat + 0.35).toFixed(3)}`;

  const floodUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${district.lat}&longitude=${district.lng}&daily=river_discharge,river_discharge_mean&past_days=3&forecast_days=7`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${district.lat}&longitude=${district.lng}&daily=precipitation_sum&past_days=3&forecast_days=3&timezone=Asia/Dhaka`;
  const s1Url = `https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=sentinel-1-rtc&bbox=${bbox}&limit=1`;
  const s2Url = `https://earth-search.aws.element84.com/v1/search?collections=sentinel-2-l2a&bbox=${bbox}&limit=1`;

  const [floodRes, weatherRes, s1Res, s2Res] = await Promise.all([
    fetchJsonWithTimeout<OpenMeteoFloodResponseItem>(floodUrl),
    fetchJsonWithTimeout<OpenMeteoWeatherResponseItem>(weatherUrl),
    fetchJsonWithTimeout<StacSearchResponse>(s1Url),
    fetchJsonWithTimeout<StacSearchResponse>(s2Url),
  ]);

  const dates = floodRes?.daily?.time ?? [];
  const disch = (floodRes?.daily?.river_discharge ?? []).map((v) =>
    typeof v === 'number' ? Number(v.toFixed(2)) : 0
  );
  const means = (floodRes?.daily?.river_discharge_mean ?? []).filter(
    (v): v is number => typeof v === 'number'
  );

  const todayIdx = Math.min(3, Math.max(0, disch.length - 1));
  const currentDischarge = disch.length > 0 ? disch[todayIdx] : null;
  const sevenDayPeak = disch.length > 0 ? Number(Math.max(...disch).toFixed(2)) : null;
  const meanBaseline =
    means.length > 0 ? Number((means.reduce((a, b) => a + b, 0) / means.length).toFixed(2)) : null;

  const { ratio, signal } = classifyDischargeSignal(currentDischarge, meanBaseline, sevenDayPeak);

  const rain = (weatherRes?.daily?.precipitation_sum ?? []).map((v) =>
    typeof v === 'number' ? Number(v.toFixed(1)) : 0
  );
  const rainToday = rain.length > 3 ? rain[3] : null;
  const rain72h =
    rain.length >= 4 ? Number((rain[1] + rain[2] + rain[3]).toFixed(1)) : null;

  const s1Feat = s1Res?.features?.[0];
  const s2Feat = s2Res?.features?.[0];

  // Ensure details lookup is kept cleanly available
  void getDistrictDetails64(district.id, district.nameBn);

  const snapshot: DistrictLiveSnapshot = {
    districtId: district.id,
    districtName: district.nameEn,
    fetchedAt: new Date().toISOString(),
    currentDischargeM3s: currentDischarge,
    sevenDayPeakM3s: sevenDayPeak,
    meanBaselineM3s: meanBaseline,
    dischargeRatio: ratio,
    signalLevel: signal,
    rainTodayMm: rainToday,
    rain72hMm: rain72h,
    dailyDates: dates,
    dailyDischargeM3s: disch,
    dailyRainMm: rain,
    latestSentinel1: s1Feat
      ? {
          id: s1Feat.id,
          collection: 'sentinel-1-rtc',
          mission: 'Sentinel-1 SAR',
          datetime: s1Feat.properties?.datetime ?? '',
          orbitState: s1Feat.properties?.['sat:orbit_state'],
          previewUrl: s1Feat.assets?.rendered_preview?.href,
          bbox: s1Feat.bbox ?? [],
          sourceProvider: 'Microsoft Planetary Computer STAC',
        }
      : null,
    latestSentinel2: s2Feat
      ? {
          id: s2Feat.id,
          collection: 'sentinel-2-l2a',
          mission: 'Sentinel-2 Optical',
          datetime: s2Feat.properties?.datetime ?? '',
          cloudCoverPercent:
            typeof s2Feat.properties?.['eo:cloud_cover'] === 'number'
              ? Number(s2Feat.properties['eo:cloud_cover'].toFixed(1))
              : null,
          previewUrl: s2Feat.assets?.thumbnail?.href,
          bbox: s2Feat.bbox ?? [],
          sourceProvider: 'Element84 Earth Search STAC',
        }
      : null,
  };

  districtCache.set(district.id, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: snapshot,
  });

  return snapshot;
}

export function getCachedTelemetryFlag(): {
  openFloodConnected: boolean;
  openStacConnected: boolean;
} {
  return {
    openFloodConnected: Boolean(cachedSummary?.data.openFloodAvailable),
    openStacConnected: Boolean(cachedSummary?.data.openStacAvailable),
  };
}
