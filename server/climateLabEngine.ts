import type { ClimateLabSimulation, DistrictRecord } from '../src/types';
import { fetchDistrictClimateDataset } from './climateDataService';

export async function runClimateLabSimulation(params: {
  district: DistrictRecord;
  scenarioType: 'extreme-monsoon' | 'flash-flood' | 'sensor-gap-fill';
  rainfallMultiplier: number;
  missingRatePct: number;
}): Promise<ClimateLabSimulation> {
  const dataset = await fetchDistrictClimateDataset(params.district);
  const multiplier = Math.max(1.0, Math.min(3.5, Number(params.rainfallMultiplier) || 1.8));
  const missingRate = Math.max(0, Math.min(45, Math.round(Number.isFinite(params.missingRatePct) ? params.missingRatePct : 15)));

  // Take 30-day window from ERA5 baseline to ground synthetic perturbation realistically
  const baseWindow = dataset.historyRows.slice(-30);
  const baselineRainSeries =
    baseWindow.length >= 15
      ? baseWindow.map((r, i) => ({
          dayLabel: r.date.slice(5),
          rain: Math.max(0, r.precipitationMm ?? (i % 4 === 0 ? 12 : 3)),
          disch: Math.max(15, r.dischargeM3s ?? 110),
        }))
      : Array.from({ length: 30 }, (_, i) => ({
          dayLabel: `D-${30 - i}`,
          rain: Number((8 + 14 * Math.abs(Math.sin(i / 4))).toFixed(1)),
          disch: 130 + i * 3,
        }));

  let prevDisch = baselineRainSeries[0]?.disch ?? 120;
  let sqGapErr = 0;
  let gapCount = 0;

  const series = baselineRainSeries.map((pt, idx) => {
    const spikeFactor =
      params.scenarioType === 'flash-flood' && idx >= 14 && idx <= 20
        ? multiplier * 1.45
        : params.scenarioType === 'extreme-monsoon' && idx >= 10
          ? multiplier
          : multiplier * 0.85;

    const syntheticRain = Number((pt.rain * spikeFactor + (idx === 16 ? 38 : 0)).toFixed(1));
    const syntheticDischarge = Number(
      Math.max(10, prevDisch * 0.78 + syntheticRain * 3.4 + 28).toFixed(1)
    );
    prevDisch = syntheticDischarge;

    // Deterministic pseudo-gap mask based on requested missingRatePct
    const isGap = ((idx * 17 + 7) % 100) < missingRate;
    const neighborMean =
      idx > 0 && idx < baselineRainSeries.length - 1
        ? (baselineRainSeries[idx - 1].rain + baselineRainSeries[idx + 1].rain) *
          0.5 *
          spikeFactor
        : syntheticRain * 0.92;
    const imputedRain = isGap ? Number(neighborMean.toFixed(1)) : syntheticRain;

    if (isGap) {
      sqGapErr += Math.pow(imputedRain - syntheticRain, 2);
      gapCount += 1;
    }

    return {
      dayLabel: pt.dayLabel,
      historicalBaselineRainMm: Number(pt.rain.toFixed(1)),
      syntheticRainMm: syntheticRain,
      imputedRainMm: imputedRain,
      syntheticDischargeM3s: syntheticDischarge,
      isGapSimulated: isGap,
    };
  });

  const imputationRmseMm =
    gapCount > 0 ? Number(Math.sqrt(sqGapErr / gapCount).toFixed(2)) : 0;

  return {
    districtId: params.district.id,
    districtNameBn: params.district.nameBn,
    generatedAt: new Date().toISOString(),
    dataStatus: 'SIMULATION',
    warningBanner: 'SYNTHETIC DATA — NOT REAL-WORLD OBSERVATIONS',
    scenarioType: params.scenarioType,
    rainfallMultiplier: multiplier,
    missingRatePct: missingRate,
    imputationRmseMm,
    peakSyntheticRainMm: Number(
      Math.max(...series.map((s) => s.syntheticRainMm)).toFixed(1)
    ),
    peakSyntheticDischargeM3s: Number(
      Math.max(...series.map((s) => s.syntheticDischargeM3s)).toFixed(1)
    ),
    series,
  };
}
