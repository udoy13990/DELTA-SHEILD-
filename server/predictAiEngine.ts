import type { DistrictRecord, HorizonEvaluation, PredictAiForecastResult, PredictHorizonItem, PredictRiskTier } from '../src/types';
import { createDemoClimateDataset, fetchDistrictClimateDataset, type DistrictClimateDataset } from './climateDataService';
import { classificationMetrics, dateOffset, finite, fitRidge, percentile, predictRidge, regressionMetrics, utcDate, type RidgeFit } from './predictionMath';
import { MODEL_ARCHITECTURE, MODEL_VERSION, recordEvaluation } from './modelMetadata';

export class PredictionUnavailable extends Error {
  readonly code = 'PREDICTION_UNAVAILABLE';
  constructor(message: string, public reasons: string[], public sources: DistrictClimateDataset['sources'] = []) { super(message); this.name = 'PredictionUnavailable'; }
}
interface Day { date: string; rain: number; flow: number; memory: number; features: number[] }
interface ForecastModel { kind: 'ridge' | 'persistence'; fit?: RidgeFit }
interface Backtest { actual: number[]; predicted: number[]; persistence: number[]; dates: string[]; rainfall: number[] }
const cache = new Map<string, { expiresAt: number; originDate: string; data: PredictAiForecastResult }>();
const pending = new Map<string, Promise<PredictAiForecastResult>>();
const round = (value: number) => Math.round(value * 100) / 100;
const horizons = ['24h', '48h', '72h'] as const;

export function validatePredictionDataset(dataset: DistrictClimateDataset, now = Date.now()): void {
  const reasons: string[] = [];
  if (dataset.historyRows.some(row => typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !Number.isFinite(Date.parse(row.date)) || utcDate(Date.parse(row.date)) !== row.date)) throw new PredictionUnavailable('ইতিহাসের তারিখ সঠিক নয়।', ['উৎসের সঠিক দৈনিক তারিখ প্রয়োজন।'], dataset.sources);
  if (!finite(Date.parse(dataset.fetchedAt)) || now - Date.parse(dataset.fetchedAt) > 30 * 60 * 1000 || Date.parse(dataset.fetchedAt) > now + 60000) reasons.push('উৎসের তথ্য পুরোনো অথবা সময় সঠিক নয়।');
  if (dataset.originDate !== dateOffset(utcDate(now), -1)) reasons.push('সর্বশেষ সম্পূর্ণ দিনের নদী ও বৃষ্টির তথ্য প্রয়োজন।');
  if (dataset.historyRows.length < 365) reasons.push('অন্তত এক বছরের ইতিহাস প্রয়োজন।');
  const flows = dataset.historyRows.map(row => row.dischargeM3s).filter(finite);
  if (flows.length && Math.max(...flows) - Math.min(...flows) < 1e-6) reasons.push('নদীর ইতিহাসে পরিবর্তন নেই; আটকে থাকা বা অনুপযুক্ত গ্রিডের তথ্য দিয়ে ঝুঁকি নির্ধারণ করা হয়নি।');
  const invalid = dataset.historyRows.filter(row => !finite(row.dischargeM3s) || row.dischargeM3s < 0 || !finite(row.precipitationMm) || row.precipitationMm < 0);
  if (invalid.length > dataset.historyRows.length * 0.05) reasons.push('ইতিহাসের ৫ শতাংশের বেশি তথ্য অনুপস্থিত।');
  if (dataset.historyRows.at(-1)?.date !== dataset.originDate || dataset.historyRows.slice(-30).some(row => !finite(row.dischargeM3s) || row.dischargeM3s < 0 || !finite(row.precipitationMm) || row.precipitationMm < 0)) reasons.push('সাম্প্রতিক ৩০ দিনের সম্পূর্ণ ইনপুট প্রয়োজন; অনুপস্থিত মান শূন্য ধরা হয়নি।');
  if (dataset.historyRows.some((row, index, all) => index > 0 && row.date !== dateOffset(all[index - 1].date, 1))) reasons.push('ইতিহাসে দিন বাদ পড়েছে বা তারিখের ক্রম সঠিক নয়।');
  if (dataset.mode === 'live' && !dataset.archivedForecastRain) reasons.push('ইতিহাসের জন্য সংরক্ষিত আবহাওয়ার পূর্বাভাস পাওয়া যায়নি; ভবিষ্যতের প্রকৃত বৃষ্টি দিয়ে স্কোর তৈরি করা হয়নি।');
  if (dataset.mode === 'live' && ([dataset.era5Status, dataset.glofasStatus, dataset.gfsStatus].some(status => status !== 'REAL') || dataset.sources.some(source => source.status !== 'REAL'))) reasons.push('ERA5, GloFAS ও GFS—সব প্রয়োজনীয় উৎস উপলব্ধ থাকতে হবে।');
  for (let step = 1; step <= 3; step++) {
    const row = dataset.forecastRows.find(item => item.date === dateOffset(dataset.originDate, step));
    if (!row || !finite(row.gfsRainMm) || row.gfsRainMm < 0) reasons.push(`${step} দিনের বৃষ্টির পূর্বাভাস নেই; শূন্য বৃষ্টি হিসেবে ব্যবহার করা হয়নি।`);
  }
  if (reasons.length) throw new PredictionUnavailable('নির্ভরযোগ্য ইনপুট অপর্যাপ্ত—পূর্বাভাস প্রকাশ করা হয়নি।', reasons, dataset.sources);
}

function featureSeries(dataset: DistrictClimateDataset): Array<Day | null> {
  let memory = 0;
  return dataset.historyRows.map((row, index, rows) => {
    if (!finite(row.precipitationMm) || row.precipitationMm < 0 || !finite(row.dischargeM3s) || row.dischargeM3s < 0) { memory = 0; return null; }
    memory = 0.82 * memory + row.precipitationMm;
    const prior = rows[index - 1], prior2 = rows[index - 2];
    if (!prior || !prior2 || !finite(prior.dischargeM3s) || !finite(prior2.dischargeM3s) || !finite(prior.precipitationMm) || !finite(prior2.precipitationMm)) return null;
    return { date: row.date, rain: row.precipitationMm, flow: row.dischargeM3s, memory,
      features: [1, prior.dischargeM3s, prior2.dischargeM3s, row.precipitationMm, memory, row.precipitationMm + prior.precipitationMm + prior2.precipitationMm] };
  });
}
/** Shared recursive path for historical-origin hindcasts and current daily forecasts. */
export function rollout(model: ForecastModel, origin: Day, previous: Day, rainfall: number[]): number[] {
  let flow1 = origin.flow, flow2 = previous.flow, rain1 = origin.rain, rain2 = previous.rain, memory = origin.memory;
  return rainfall.map(rain => {
    memory = memory * 0.82 + rain;
    const prediction = model.kind === 'persistence' ? origin.flow : predictRidge(model.fit!, [1, flow1, flow2, rain, memory, rain + rain1 + rain2]);
    flow2 = flow1; flow1 = prediction; rain2 = rain1; rain1 = rain;
    return prediction;
  });
}
export function backtest(series: Array<Day | null>, model: ForecastModel, start: number, end: number, horizon: number, archive?: DistrictClimateDataset['archivedForecastRain']): Backtest {
  const result: Backtest = { actual: [], predicted: [], persistence: [], dates: [], rainfall: [] };
  for (let origin = Math.max(start - 1, 1); origin + horizon < end; origin++) {
    const window = series.slice(origin - 1, origin + horizon + 1);
    if (window.some(row => row === null)) continue;
    const values = window as Day[], prior = values[0], current = values[1], future = values.slice(2);
    // The archived value for step h was forecast h days before its valid hour.
    // All 24 hourly values therefore predate this daily origin. This is a fixed-lead
    // weather hindcast, not a replay of one complete NWP initialization run.
    const rainfall = future.map((row, index) => archive ? archive[row.date]?.[index] : row.rain);
    if (!rainfall.every(finite)) continue;
    const prediction = rollout(model, current, prior, rainfall as number[]).at(-1)!;
    const target = future.at(-1)!;
    result.actual.push(target.flow); result.predicted.push(prediction); result.persistence.push(current.flow); result.dates.push(target.date); result.rainfall.push(target.rain);
  }
  return result;
}
function riskTier(score: number): { tier: PredictRiskTier; label: string } {
  if (score >= 75) return { tier: 'RED', label: 'উচ্চ আপেক্ষিক প্রবাহের নজরদারি' };
  if (score >= 52) return { tier: 'ORANGE', label: 'বর্ধিত প্রবাহের নজরদারি' };
  if (score >= 30) return { tier: 'YELLOW', label: 'মাঝারি আপেক্ষিক প্রবাহ' };
  return { tier: 'GREEN', label: 'কম আপেক্ষিক প্রবাহ—নিরাপত্তার নিশ্চয়তা নয়' };
}

export function buildPredictAiForecast(district: DistrictRecord, dataset: DistrictClimateDataset, now = Date.now()): PredictAiForecastResult {
  validatePredictionDataset(dataset, now);
  const series = featureSeries(dataset), count = series.length;
  const archive = dataset.mode === 'live' ? dataset.archivedForecastRain : undefined;
  const trainEnd = Math.floor(count * 0.60), valEnd = Math.floor(count * 0.75), calibrationEnd = Math.floor(count * 0.85);
  const train = series.slice(0, trainEnd).filter((row): row is Day => row !== null);
  if (train.length < 180) throw new PredictionUnavailable('প্রশিক্ষণের সম্পূর্ণ ইতিহাস অপর্যাপ্ত।', ['অন্তত ১৮০টি বৈধ প্রশিক্ষণ নমুনা প্রয়োজন।'], dataset.sources);
  const threshold = Math.max(15, percentile(train.map(row => row.flow), 0.90)!);
  let selected: ForecastModel = { kind: 'persistence' };
  const validation = backtest(series, selected, trainEnd, valEnd, 3, archive);
  if (validation.actual.length < 20) throw new PredictionUnavailable('পদ্ধতি নির্বাচনের নমুনা অপর্যাপ্ত।', ['অন্তত ২০টি সম্পূর্ণ ভ্যালিডেশন নমুনা প্রয়োজন।'], dataset.sources);
  let bestError = regressionMetrics(validation.actual, validation.predicted).rmse ?? Infinity;
  for (const lambda of [0.25, 1, 4, 12]) {
    const candidate: ForecastModel = { kind: 'ridge', fit: fitRidge(train.map(row => row.features), train.map(row => row.flow), lambda) };
    const validation = backtest(series, candidate, trainEnd, valEnd, 3, archive);
    const error = regressionMetrics(validation.actual, validation.predicted).rmse;
    if (error !== null && error < bestError) { bestError = error; selected = candidate; }
  }
  const evaluations: HorizonEvaluation[] = [], bands: Array<number | null> = [];
  const validationSeries: PredictAiForecastResult['validationSeries'] = [];
  let firstTest: Backtest | null = null;
  for (let step = 1; step <= 3; step++) {
    const calibration = backtest(series, selected, valEnd, calibrationEnd, step, archive);
    const test = backtest(series, selected, calibrationEnd, count, step, archive);
    if (test.actual.length < 20 || calibration.actual.length < 20) throw new PredictionUnavailable('মূল্যায়নের নমুনা অপর্যাপ্ত।', ['প্রতি ধাপে অন্তত ২০টি ক্যালিব্রেশন ও টেস্ট নমুনা প্রয়োজন।'], dataset.sources);
    const errors = calibration.actual.map((actual, index) => Math.abs(calibration.predicted[index] - actual)).sort((a, b) => a - b);
    const bandIndex = Math.ceil((errors.length + 1) * 0.95) - 1;
    const band = bandIndex < errors.length ? errors[bandIndex] : null;
    bands.push(band);
    const metrics = regressionMetrics(test.actual, test.predicted), baseline = regressionMetrics(test.actual, test.persistence);
    const coverage = band === null ? null : test.actual.filter((actual, index) => Math.abs(actual - test.predicted[index]) <= band).length / test.actual.length;
    evaluations.push({ horizon: horizons[step - 1], samples: test.actual.length, mae: metrics.mae, rmse: metrics.rmse,
      persistenceMae: baseline.mae, persistenceRmse: baseline.rmse,
      rmseSkill: baseline.rmse ? 1 - metrics.rmse! / baseline.rmse : null,
      ...classificationMetrics(test.actual, test.predicted, threshold), calibrationSamples: errors.length, holdoutBandCoverage: coverage });
    if (step === 1) {
      firstTest = test;
      const val = backtest(series, selected, trainEnd, valEnd, 1, archive);
      for (const [split, result] of [['val', val], ['test', test]] as const) result.actual.forEach((actual, index) => validationSeries.push({ date: result.dates[index], actualDischargeM3s: round(actual), predictedDischargeM3s: round(result.predicted[index]), rainfallMm: round(result.rainfall[index]), split }));
    }
  }
  const origin = series.at(-1)!, previous = series.at(-2)!;
  if (!origin || !previous) throw new PredictionUnavailable('সাম্প্রতিক তথ্য নেই।', ['সাম্প্রতিক সম্পূর্ণ নদীর তথ্য প্রয়োজন।'], dataset.sources);
  const forecastRows = [1, 2, 3].map(step => dataset.forecastRows.find(row => row.date === dateOffset(dataset.originDate, step))!);
  const predicted = rollout(selected, origin, previous, forecastRows.map(row => row.gfsRainMm!));
  // Same-season reference from prior years; never use the forecast ensemble mean as climatology.
  const month = Number(dataset.originDate.slice(5, 7));
  const seasonal = train.filter(row => { const distance = Math.abs(Number(row.date.slice(5, 7)) - month); return Math.min(distance, 12 - distance) <= 1; });
  const baseline = percentile((seasonal.length ? seasonal : train).map(row => row.flow), 0.5)!;
  const forecast: PredictHorizonItem[] = predicted.map((value, index) => {
    const rain = forecastRows[index].gfsRainMm!;
    const score = Math.round(Math.max(0, Math.min(100, (value / Math.max(1, baseline) - 0.65) * 42 + Math.min(28, rain * 0.45))));
    const risk = riskTier(score), band = bands[index];
    return { horizon: horizons[index], validDate: forecastRows[index].date, labelBn: `${index + 1} দিন: ${forecastRows[index].date} (UTC)`,
      predictedDischargeM3s: round(value), providerDischargeM3s: forecastRows[index].glofasMeanM3s, baselineDischargeM3s: round(baseline), forecastRainMm: round(rain), riskScore0to100: score, riskTier: risk.tier, riskLabelBn: risk.label,
      confidenceInterval: band === null ? null : [round(Math.max(0, value - band)), round(value + band)], noteBn: 'পরীক্ষামূলক নদী-প্রবাহ সূচক; স্থানীয় বন্যা, বাঁধ ভাঙা বা ঘূর্ণিঝড়ের নিশ্চিত পূর্বাভাস নয়।' };
  });
  const first = evaluations[0], timestamp = new Date(now).toISOString();
  const warnings = [dataset.mode === 'live' ? 'মূল্যায়নে সংরক্ষিত GFS-এর নির্দিষ্ট lead-time-এর বৃষ্টি ব্যবহার হয়েছে (fixed-lead weather hindcast); ভবিষ্যতের প্রকৃত বৃষ্টি দেওয়া হয়নি। এটি একটি সম্পূর্ণ initialization run-এর replay নয়।' : 'সিন্থেটিক আবহাওয়ায় hindcast; বাস্তব পূর্বাভাসের নির্ভুলতা নয়।',
    dataset.mode === 'live' ? 'রেফারেন্স প্রবাহ GloFAS মডেল থেকে এসেছে, স্থানীয় পরিমাপক স্টেশন থেকে নয়। উচ্চ প্রবাহের সীমাটি প্রশিক্ষণ ডেটার ৯০তম পার্সেন্টাইল; সরকারি বিপদসীমা নয়।' : 'রেফারেন্স প্রবাহ ও বৃষ্টি সম্পূর্ণ সিন্থেটিক। উচ্চ প্রবাহের সীমা সিন্থেটিক প্রশিক্ষণ ডেটা থেকে এসেছে; সরকারি বিপদসীমা নয়।',
    'ত্রুটি ব্যান্ড আলাদা ক্যালিব্রেশন অংশে নির্ধারিত; সময়-নির্ভরতার কারণে ভবিষ্যতে ৯৫% কভারেজ নিশ্চিত নয়।'];
  if (!first.positiveEvents) warnings.push('টেস্ট অংশে উচ্চ-প্রবাহের উদাহরণ নেই; F1/recall দিয়ে শনাক্তকরণ দক্ষতা বিচার করা যাবে না।');
  if (dataset.mode === 'demo') warnings.unshift('সিন্থেটিক প্রদর্শনী; এই ফল বাস্তব পূর্বাভাস বা বাস্তব নির্ভুলতার প্রমাণ নয়।');
  const importance = selected.kind === 'ridge' ? selected.fit!.weights.slice(1).map(Math.abs) : [1, 0, 0, 0, 0];
  const importanceTotal = importance.reduce((sum, value) => sum + value, 0) || 1;
  const result: PredictAiForecastResult = {
    districtId: district.id, districtNameBn: district.nameBn, districtNameEn: district.nameEn, generatedAt: timestamp,
    dataStatus: dataset.mode === 'demo' ? 'SIMULATION' : 'MODEL OUTPUT', inputDataStatus: dataset.mode === 'demo' ? 'DEMO' : 'REAL',
    operationalReady: false, forecastOriginDate: dataset.originDate, evaluationMode: dataset.mode === 'live' ? 'FIXED_LEAD_ARCHIVED_WEATHER_HINDCAST' : 'SYNTHETIC_HINDCAST', selectedModel: selected.kind,
    sourceProvenance: dataset.sources, horizonEvaluations: evaluations, evaluationWarnings: warnings,
    dataSources: dataset.sources.filter(source => source.status !== 'UNAVAILABLE').map(source => source.name), modelArchitecture: MODEL_ARCHITECTURE, modelVersion: MODEL_VERSION,
    scoreDisclaimerBn: 'পরীক্ষামূলক আপেক্ষিক নদী-প্রবাহ সূচক; এটি বন্যার সম্ভাবনা বা সরকারি সতর্কবার্তা নয়। দৈনিক ধাপগুলো UTC দিনের জন্য, বর্তমান সময় থেকে ঘূর্ণায়মান ২৪ ঘণ্টা নয়।',
    splitSummary: { totalDays: count, trainDays: train.length, valDays: series.slice(trainEnd, valEnd).filter(Boolean).length, calibrationDays: series.slice(valEnd, calibrationEnd).filter(Boolean).length,
      testDays: firstTest!.actual.length, trainRange: `${train[0].date} → ${train.at(-1)!.date}`, valRange: `${dataset.historyRows[trainEnd].date} → ${dataset.historyRows[valEnd - 1].date}`,
      testRange: `${dataset.historyRows[calibrationEnd].date} → ${dataset.originDate}`, missingDaysFilled: 0, missingDaysExcluded: dataset.missingDaysCount },
    horizons: forecast,
    evaluationMetrics: { maeM3s: round(first.mae!), rmseM3s: round(first.rmse!), precision: first.precision, recall: first.recall, f1Score: first.f1Score, accuracy: first.accuracy,
      thresholdM3s: round(threshold), confusionMatrix: first.confusionMatrix, testSamplesCount: first.samples,
      labelNote: 'Fixed-lead weather daily-discharge hindcast (synthetic in demo mode); not verified flood-event accuracy. Train/validation/calibration/test are chronological and separate.' },
    validationSeries, featureImportances: ['পূর্ববর্তী দিনের প্রবাহ', 'দুই দিন আগের প্রবাহ', 'দৈনিক বৃষ্টি', 'সঞ্চিত বৃষ্টির স্মৃতি', 'তিন দিনের বৃষ্টি'].map((name, index) => ({ featureBn: name, weightPct: Math.round(100 * importance[index] / importanceTotal), descriptionBn: 'স্কেল-সমন্বিত সহগ; কারণ-প্রভাবের প্রমাণ নয়।' })),
    explainabilityFactorsBn: [`নির্বাচিত পদ্ধতি: ${selected.kind === 'ridge' ? 'রিজ রিগ্রেশন' : 'আগের প্রবাহ অপরিবর্তিত রাখার বেসলাইন'}। পদ্ধতি নির্বাচন হয়েছে ভ্যালিডেশন অংশে, টেস্ট অংশে নয়।`, `সম্পূর্ণ ইতিহাস ${count} দিন; অনুপস্থিত মান দিয়ে মিথ্যা শূন্য তৈরি করা হয়নি।`, ...warnings],
    limitationsNoteBn: 'এই সংস্করণ পরীক্ষামূলক। বহু স্টেশন, একাধিক বন্যা মৌসুম, সম্পূর্ণ initialization run-এর replay ও বাস্তব গেজ-তথ্যে স্বাধীন যাচাই বাকি।',
  };
  if (dataset.mode === 'live') recordEvaluation(timestamp);
  return result;
}

export async function generatePredictAiForecast(district: DistrictRecord, mode: 'live' | 'demo' = 'live'): Promise<PredictAiForecastResult> {
  const key = `${district.id}:${mode}`, cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now() && cached.originDate === dateOffset(utcDate(), -1)) return cached.data;
  const existing = pending.get(key);
  if (existing) return existing;
  const request = (async () => {
    const dataset = mode === 'demo' ? createDemoClimateDataset(district) : await fetchDistrictClimateDataset(district);
    const data = buildPredictAiForecast(district, dataset);
    cache.set(key, { data, originDate: dataset.originDate, expiresAt: Date.now() + 10 * 60 * 1000 });
    return data;
  })().finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}
