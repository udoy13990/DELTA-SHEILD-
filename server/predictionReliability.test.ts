import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createDemoClimateDataset } from './climateDataService';
import { backtest, buildPredictAiForecast, PredictionUnavailable, rollout, validatePredictionDataset } from './predictAiEngine';
import { allocateBudget, classificationMetrics, dateOffset, fitRidge, predictRidge } from './predictionMath';
import { classifyDischargeSignal, dailyValue, hourlyRain, recentFlow } from './telemetryMath';
import { simulateRescueOptimization } from './rescueOptimizerEngine';
import { getSatelliteBackendHealth, runSatelliteAnalysis, validAnalysisGeometry } from './satelliteBackend';
import { buildInitialDistrictRecords } from '../src/data/bangladeshGeo';

const now = Date.parse('2026-12-14T12:00:00Z');
const districts = buildInitialDistrictRecords();
const district = districts.find(d => d.id === 'sunamganj')!;
function fixture() {
  const dataset = createDemoClimateDataset(district, '2026-12-14');
  dataset.fetchedAt = new Date(now).toISOString();
  return dataset;
}
const unavailable = (error: unknown) => error instanceof PredictionUnavailable && error.reasons.length > 0;

describe('honest event metrics', () => {
  it('does not claim perfect flood detection when there are no positive events', () => {
    const result = classificationMetrics([1, 2, 3], [1, 2, 3], 10);
    assert.equal(result.f1Score, null); assert.equal(result.recall, null); assert.equal(result.precision, null);
    assert.equal(result.accuracy, 1); assert.equal(result.positiveEvents, 0);
  });
  it('counts missed events and false alarms without hiding them', () => {
    const result = classificationMetrics([20, 5, 30, 2], [5, 20, 30, 2], 10);
    assert.deepEqual(result.confusionMatrix, { tp: 1, fn: 1, fp: 1, tn: 1 });
    assert.equal(result.f1Score, .5);
    assert.equal(classificationMetrics([20], [0], 10).f1Score, 0);
  });
});
describe('forecast publication gates', () => {
  it('distinguishes a real zero-rain forecast from absent rainfall', () => {
    const data = fixture(); data.forecastRows[0].gfsRainMm = 0;
    assert.doesNotThrow(() => validatePredictionDataset(data, now));
    data.forecastRows[0].gfsRainMm = null;
    assert.throws(() => validatePredictionDataset(data, now), unavailable);
  });
  it('rejects missing GFS even when historical sources claim REAL', () => {
    const data = fixture(); data.mode = 'live'; data.era5Status = data.glofasStatus = 'REAL';
    assert.throws(() => buildPredictAiForecast(district, data, now), unavailable);
  });
  it('rejects a stale snapshot, future timestamp and stale origin date', () => {
    for (const timestamp of [now - 31 * 60000, now + 120000]) {
      const data = fixture(); data.fetchedAt = new Date(timestamp).toISOString();
      assert.throws(() => validatePredictionDataset(data, now), unavailable);
    }
    const data = fixture(); data.originDate = '2026-12-12';
    assert.throws(() => validatePredictionDataset(data, now), unavailable);
  });
  it('rejects recent gaps, non-finite data and missing calendar dates', () => {
    for (const value of [null, NaN, Infinity, -1]) {
      const data = fixture(); data.historyRows.at(-1)!.dischargeM3s = value;
      assert.throws(() => validatePredictionDataset(data, now), unavailable);
    }
    const data = fixture(); data.historyRows.splice(10, 1);
    assert.throws(() => validatePredictionDataset(data, now), unavailable);
  });
  it('rejects excessive missing history instead of filling it with smooth numbers', () => {
    const data = fixture(); data.historyRows.slice(0, 100).forEach(row => { row.precipitationMm = null; });
    assert.throws(() => validatePredictionDataset(data, now), unavailable);
  });
});
describe('chronological numerical evaluation', () => {
  it('fits and predicts at different feature scales without infinite coefficients', () => {
    const x = Array.from({ length: 80 }, (_, i) => [1, i * 100000, i % 7]);
    const y = x.map(row => 7 + row[1] * .003 + row[2] * 2);
    const fit = fitRidge(x, y, .001);
    assert.ok(Math.abs(predictRidge(fit, [1, 4000000, 3]) - 12013) < 2);
    assert.throws(() => fitRidge([[1, NaN]], [2], 1));
  });
  it('evaluates all three recursive horizons and compares against persistence', () => {
    const result = buildPredictAiForecast(district, fixture(), now);
    assert.equal(result.dataStatus, 'SIMULATION'); assert.equal(result.inputDataStatus, 'DEMO');
    assert.equal(result.operationalReady, false);
    assert.equal(result.horizonEvaluations.length, 3);
    assert.equal(result.horizons[0].validDate, '2026-12-14');
    assert.equal(result.horizons[2].validDate, '2026-12-16');
    for (const row of result.horizonEvaluations) {
      assert.ok(row.samples > 100); assert.ok(row.calibrationSamples > 50);
      assert.ok(Number.isFinite(row.rmse)); assert.ok(Number.isFinite(row.persistenceRmse));
      assert.ok(row.holdoutBandCoverage! >= 0 && row.holdoutBandCoverage! <= 1);
    }
    assert.ok(result.evaluationWarnings.some(message => message.includes('hindcast')));
    assert.equal(result.splitSummary.missingDaysFilled, 0);
  });
  it('keeps model choice, training threshold and calibration bands independent of held-out test targets', () => {
    const data = fixture(), first = buildPredictAiForecast(district, data, now);
    data.historyRows.slice(Math.floor(data.historyRows.length * .85)).forEach(row => { row.dischargeM3s! += 1000; });
    const changed = buildPredictAiForecast(district, data, now);
    assert.equal(first.selectedModel, changed.selectedModel);
    assert.equal(first.evaluationMetrics.thresholdM3s, changed.evaluationMetrics.thresholdM3s);
    first.horizons.forEach((row, index) => {
      const a = row.confidenceInterval!, b = changed.horizons[index].confidenceInterval!;
      assert.ok(Math.abs((a[1] - a[0]) - (b[1] - b[0])) < .03);
    });
    assert.notEqual(first.evaluationMetrics.rmseM3s, changed.evaluationMetrics.rmseM3s);
  });
  it('uses its own previous predictions during a multi-day rollout', () => {
    const fit = { weights: [0, 2, 0, 1, 0, 0], means: [0, 0, 0, 0, 0, 0], scales: [1, 1, 1, 1, 1, 1] };
    const day = { date: '2026-12-13', flow: 10, rain: 0, memory: 0, features: [] };
    assert.deepEqual(rollout({ kind: 'ridge', fit }, day, day, [1, 1, 1]), [21, 43, 87]);
  });
});
describe('telemetry semantics', () => {
  it('does not return a Normal signal for missing inputs', () => {
    assert.equal(classifyDischargeSignal(null, 20, 30).signal, 'Unassessed');
    assert.equal(classifyDischargeSignal(20, null, 30).signal, 'Unassessed');
    assert.equal(classifyDischargeSignal(20, 10, null).signal, 'Unassessed');
  });
  it('aligns dates and excludes future flows from the historical baseline', () => {
    const dates = Array.from({ length: 37 }, (_, index) => dateOffset('2026-12-14', index - 30));
    const values = dates.map((_, index) => index < 30 ? 10 : 100);
    const result = recentFlow(dates, values, now);
    assert.equal(result.current, 100); assert.equal(result.baseline, 10); assert.equal(result.peak, 100);
    assert.equal(result.signal, 'High Watch');
    assert.equal(dailyValue(['2026-12-13'], [0], '2026-12-14'), null);
    assert.equal(dailyValue(['2026-12-14'], [0], '2026-12-14'), 0);
  });
  it('sums complete rolling rain windows and keeps a missing hour unknown', () => {
    const dates = Array.from({ length: 150 }, (_, index) => new Date(now + (index - 75) * 3600000).toISOString().slice(0, 16));
    const rain: Array<number | null> = dates.map(() => 1);
    assert.equal(hourlyRain(dates, rain, 24, false, now), 24);
    assert.equal(hourlyRain(dates, rain, 72, true, now), 72);
    rain[75] = null; assert.equal(hourlyRain(dates, rain, 24, false, now), null);
  });
});
describe('resource conservation', () => {
  it('conserves all budgets, including zero and budgets below the district count', () => {
    for (const total of [0, 1, 5, 11, 100]) {
      const result = simulateRescueOptimization({ districts, totalTeams: total, totalBoats: total, totalFoodKits: total, totalMedicalKits: total });
      for (const field of ['aiTeams', 'basicTeams', 'aiBoats', 'aiFoodKits', 'aiMedicalKits'] as const) assert.equal(result.allocationsByDistrict.reduce((sum, row) => sum + row[field], 0), total);
      assert.equal(result.basicAllocation.avgResponseHours, null);
      assert.equal(result.aiOptimizedAllocation.avgResponseHours, null);
    }
  });
  it('rejects invalid budgets and handles equal/all-zero priority weights deterministically', () => {
    assert.throws(() => allocateBudget(-1, [1, 2])); assert.throws(() => allocateBudget(1, [NaN]));
    assert.deepEqual(allocateBudget(5, [0, 0, 0]), [2, 2, 1]);
    assert.deepEqual(allocateBudget(5, [1, 1, 1, 1, 1, 1]), [1, 1, 1, 1, 1, 0]);
  });
});
describe('satellite provenance', () => {
  const geometry = { type: 'Polygon' as const, coordinates: [[[91, 24], [91.1, 24], [91.1, 24.1], [91, 24]]] };
  it('requires closed finite geometry instead of silently substituting demo boundaries', () => {
    assert.equal(validAnalysisGeometry(geometry), true);
    assert.equal(validAnalysisGeometry({ type: 'Point', coordinates: [91, 24] }), false);
    assert.equal(validAnalysisGeometry({ type: 'Polygon', coordinates: [[[NaN, 24]]] }), false);
    assert.equal(validAnalysisGeometry(null), false);
  });
  it('does not equate credentials or a failed processing request with a live result', async t => {
    const before = process.env.FASTAPI_BACKEND_URL;
    t.after(() => { if (before === undefined) delete process.env.FASTAPI_BACKEND_URL; else process.env.FASTAPI_BACKEND_URL = before; });
    delete process.env.FASTAPI_BACKEND_URL;
    assert.equal((await getSatelliteBackendHealth()).connected, false);
    process.env.FASTAPI_BACKEND_URL = 'http://satellite.example.test';
    const mock = t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ mode: 'DEMO', earth_engine_initialized: false }), { status: 200 }));
    assert.equal((await getSatelliteBackendHealth()).connected, false);
    const input = { district_id: district.id, geometry_geojson: geometry, pre_flood_start: '2026-01-01', pre_flood_end: '2026-01-10', post_flood_start: '2026-02-01', post_flood_end: '2026-02-10', polarization: 'VH' as const, orbit_direction: 'DESCENDING' as const };
    await assert.rejects(runSatelliteAnalysis(input), /invalid or unverified/);
    mock.mock.mockImplementation(async () => new Response(JSON.stringify({ mode: 'LIVE', district_id: district.id, inundated_area_km2: 3, pre_image_count: 2, post_image_count: 2, methodology: 'Measured pixel mask' }), { status: 200 }));
    assert.equal((await runSatelliteAnalysis(input)).inundated_area_km2, 3);
  });
});

describe('source response integrity', () => {
  it('rejects a flat river history rather than publishing manufactured high accuracy', () => {
    const data = fixture(); data.historyRows.forEach(row => { row.dischargeM3s = 120; });
    assert.throws(() => validatePredictionDataset(data, now), unavailable);
  });
  it('preserves an unavailable forecast source and null rainfall through the HTTP adapter', async t => {
    const { fetchDistrictClimateDataset } = await import('./climateDataService');
    const { utcDate } = await import('./predictionMath');
    const data = createDemoClimateDataset(district, utcDate());
    const dates = data.historyRows.map(row => row.date);
    t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
      const url = String(input);
      if (new URL(url).hostname === 'api.open-meteo.com') return new Response('{}', { status: 400 });
      const daily = url.includes('flood-api') ? { time: dates, river_discharge: data.historyRows.map(row => row.dischargeM3s) }
        : { time: dates, precipitation_sum: data.historyRows.map(row => row.precipitationMm) };
      return new Response(JSON.stringify({ daily }), { status: 200 });
    });
    const result = await fetchDistrictClimateDataset({ ...district, id: 'source-failure-test' });
    assert.equal(result.gfsStatus, 'UNAVAILABLE');
    assert.equal(result.sources.find(source => source.id === 'gfs')!.error, 'HTTP 400');
    assert.ok(result.forecastRows.every(row => row.gfsRainMm === null));
    assert.throws(() => validatePredictionDataset(result), unavailable);
  });
  it('recognizes a healthy empty hazard catalog without inventing events', async t => {
    const { getLiveTelemetrySummary } = await import('./liveTelemetry');
    t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
      const url = String(input);
      const data = url.includes('eonet') ? { events: [] } : url.includes('/search') ? { features: [] } : url.includes('/elevation') ? { elevation: districts.map(() => 0) } : [];
      return new Response(JSON.stringify(data), { status: 200 });
    });
    const result = await getLiveTelemetrySummary(true);
    assert.equal(result.eonetAvailable, true);
    assert.equal(result.sourceHealth!.eonet.connected, true);
    assert.deepEqual(result.eonetFloodEvents, []);
    assert.equal(result.openWeatherAvailable, false);
    assert.ok(result.districtsLive.every(row => row.signalLevel === 'Unassessed' && row.rain24hMm === null));
  });
});


describe('archived forecast evaluation', () => {
  it('builds the complete public-mode response from controlled valid source fixtures and refuses insufficient archives', () => {
    const data = fixture(); data.mode = 'live';
    data.era5Status = data.glofasStatus = data.gfsStatus = 'REAL';
    data.sources = ['era5', 'glofas', 'gfs', 'gfs-archive'].map(id => ({ ...data.sources[0], id, name: 'Controlled test fixture', status: 'REAL' as const }));
    data.archivedForecastRain = Object.fromEntries(data.historyRows.map(row => [row.date, [row.precipitationMm!, row.precipitationMm!, row.precipitationMm!]]));
    const result = buildPredictAiForecast(district, data, now);
    assert.equal(result.dataStatus, 'MODEL OUTPUT'); assert.equal(result.inputDataStatus, 'REAL');
    assert.equal(result.evaluationMode, 'FIXED_LEAD_ARCHIVED_WEATHER_HINDCAST');
    assert.equal(result.operationalReady, false);
    assert.ok(result.horizonEvaluations.every(row => row.samples > 100 && Number.isFinite(row.rmse)));
    data.archivedForecastRain = {};
    assert.throws(() => buildPredictAiForecast(district, data, now), unavailable);
  });
  it('uses the archived weather for each forecast lead, never the future actual rain', () => {
    const series = Array.from({ length: 8 }, (_, index) => ({ date: dateOffset('2026-01-01', index), rain: 999, flow: 10, memory: 0, features: [] }));
    const model = { kind: 'ridge' as const, fit: { weights: [0, 0, 0, 1, 0, 0], means: [0, 0, 0, 0, 0, 0], scales: [1, 1, 1, 1, 1, 1] } };
    const archive = Object.fromEntries(series.map(row => [row.date, [2, 3, 5]]));
    for (const horizon of [1, 2, 3]) {
      const result = backtest(series, model, 2, series.length, horizon, archive);
      assert.ok(result.predicted.length > 0);
      assert.ok(result.predicted.every(value => value === [2, 3, 5][horizon - 1]));
    }
    assert.equal(backtest(series, model, 2, series.length, 3, {}).predicted.length, 0);
  });
  for (const duplicateHour of [false, true]) it(`aggregates only 24 distinct, complete archived hours (duplicate=${duplicateHour})`, async t => {
    const { fetchDistrictClimateDataset } = await import('./climateDataService');
    const { utcDate } = await import('./predictionMath');
    const data = createDemoClimateDataset(district, utcDate());
    const dates = [...data.historyRows.map(row => row.date), ...data.forecastRows.map(row => row.date)];
    const archiveDates = dates.slice(-230, -3);
    const times = archiveDates.flatMap(date => Array.from({ length: 24 }, (_, hour) => `${date}T${String(hour).padStart(2, '0')}:00`));
    if (duplicateHour) times[23] = times[22];
    t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('previous-runs')) return new Response(JSON.stringify({ hourly: { time: times,
        precipitation_previous_day1: times.map(() => 1), precipitation_previous_day2: times.map(() => 2), precipitation_previous_day3: times.map(() => 3) } }));
      const daily = url.includes('flood-api') ? { time: dates, river_discharge: dates.map((_, i) => 100 + i % 70) }
        : { time: dates, precipitation_sum: dates.map(() => 1) };
      return new Response(JSON.stringify({ daily }));
    });
    const result = await fetchDistrictClimateDataset({ ...district, id: `archive-test-${duplicateHour}` });
    assert.equal(result.sources.find(source => source.id === 'gfs-archive')!.status, 'REAL');
    assert.deepEqual(result.archivedForecastRain![archiveDates[0]], duplicateHour ? [null, null, null] : [24, 48, 72]);
    assert.deepEqual(result.archivedForecastRain![archiveDates[1]], [24, 48, 72]);
    assert.equal(result.sources.find(source => source.id === 'gfs-archive')!.missingValues, duplicateHour ? 1 : 0);
    assert.doesNotThrow(() => validatePredictionDataset(result));
  });
});
