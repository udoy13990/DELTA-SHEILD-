import type { DischargeSignal } from '../src/types';
import { completeSum, dateOffset, DAY_MS, finite, utcDate } from './predictionMath';
export function dailyValue(dates: string[], values: unknown[], date: string): number | null {
  const value = values[dates.indexOf(date)];
  return finite(value) && value >= 0 ? value : null;
}
export function recentFlow(dates: string[], values: unknown[], now = Date.now()) {
  const today = utcDate(now), current = dailyValue(dates, values, today);
  const historical = Array.from({ length: 30 }, (_, index) => dailyValue(dates, values, dateOffset(today, -index - 1)));
  const valid = historical.filter(finite);
  const baseline = valid.length >= 25 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  const future = Array.from({ length: 7 }, (_, index) => dailyValue(dates, values, dateOffset(today, index)));
  const peak = future.every(finite) ? Math.max(...future as number[]) : null;
  return { current, baseline, peak, ...classifyDischargeSignal(current, baseline, peak) };
}
export function classifyDischargeSignal(current: number | null, baseline: number | null, peak: number | null): { ratio: number | null; signal: DischargeSignal } {
  if (!finite(current) || !finite(baseline) || baseline <= 0 || !finite(peak)) return { ratio: null, signal: 'Unassessed' };
  const ratio = Math.max(current, peak) / baseline;
  return { ratio, signal: ratio >= 1.8 && peak >= 50 ? 'High Watch' : ratio >= 1.3 && peak >= 25 ? 'Elevated' : 'Normal' };
}
export function hourlyRain(dates: string[], values: unknown[], hours: number, future: boolean, now = Date.now()): number | null {
  const byHour = new Map(dates.map((date, index) => [Date.parse(date.endsWith('Z') ? date : `${date}Z`), values[index]]));
  const boundary = Math.floor(now / (DAY_MS / 24)) * (DAY_MS / 24);
  const sum = completeSum(Array.from({ length: hours }, (_, index) => {
    const timestamp = boundary + (future ? index + 1 : -index) * (DAY_MS / 24), value = byHour.get(timestamp);
    return finite(value) && value >= 0 ? value : null;
  }));
  return sum === null ? null : Math.round(sum * 10) / 10;
}
