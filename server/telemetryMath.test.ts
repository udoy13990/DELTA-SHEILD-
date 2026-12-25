import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dateOffset } from './predictionMath';
import { classifyDischargeSignal, dailyValue, hourlyRain, recentFlow } from './telemetryMath';

const now = Date.parse('2026-12-14T12:00:00Z');

describe('dailyValue', () => {
  it('returns a matching non-negative finite value, including zero', () => {
    assert.equal(dailyValue(['2026-12-13', '2026-12-14'], [12, 0], '2026-12-14'), 0);
  });

  it('returns null for missing, negative, or non-finite values', () => {
    assert.equal(dailyValue(['2026-12-13'], [12], '2026-12-14'), null);
    assert.equal(dailyValue(['2026-12-14'], [-1], '2026-12-14'), null);
    assert.equal(dailyValue(['2026-12-14'], [NaN], '2026-12-14'), null);
    assert.equal(dailyValue(['2026-12-14'], [Infinity], '2026-12-14'), null);
  });
});

describe('classifyDischargeSignal', () => {
  it('does not assess a signal when required values are missing or invalid', () => {
    for (const input of [
      [null, 20, 30],
      [20, null, 30],
      [20, 10, null],
      [20, 0, 30],
      [20, -10, 30],
      [NaN, 20, 30],
      [20, 20, Infinity],
    ] as const) {
      assert.deepEqual(classifyDischargeSignal(input[0], input[1], input[2]), {
        ratio: null,
        signal: 'Unassessed',
      });
    }
  });

  it('uses the higher of current or peak flow when calculating the ratio', () => {
    assert.deepEqual(classifyDischargeSignal(40, 20, 30), {
      ratio: 2,
      signal: 'Elevated',
    });
  });

  it('classifies exact Elevated and High Watch thresholds', () => {
    assert.deepEqual(classifyDischargeSignal(26, 20, 25), {
      ratio: 1.3,
      signal: 'Elevated',
    });
    assert.deepEqual(classifyDischargeSignal(40, 20, 50), {
      ratio: 2.5,
      signal: 'High Watch',
    });
  });

  it('returns Normal below Elevated thresholds and respects the peak gates', () => {
    assert.equal(classifyDischargeSignal(12, 10, 24).signal, 'Normal');
    assert.equal(classifyDischargeSignal(15, 10, 24).signal, 'Normal');
    assert.equal(classifyDischargeSignal(17, 10, 49).signal, 'Elevated');
  });
});

describe('recentFlow', () => {
  it('aligns dates and uses the 30 previous days for a baseline', () => {
    const dates = Array.from({ length: 37 }, (_, index) => dateOffset('2026-12-14', index - 30));
    const values: Array<number | null> = dates.map((_, index) => index < 30 ? 10 : 100);

    const result = recentFlow(dates, values, now);

    assert.equal(result.current, 100);
    assert.equal(result.baseline, 10);
    assert.equal(result.peak, 100);
    assert.equal(result.signal, 'High Watch');
  });

  it('requires 25 valid historical days before reporting a baseline', () => {
    const dates = Array.from({ length: 31 }, (_, index) => dateOffset('2026-12-14', index - 30));
    const values: Array<number | null> = dates.map((_, index) => index < 6 ? null : 10);
    values[30] = 100;

    const result = recentFlow(dates, values, now);

    assert.equal(result.baseline, null);
    assert.equal(result.signal, 'Unassessed');
  });

  it('returns a null peak unless all seven forecast days are valid', () => {
    const dates = Array.from({ length: 37 }, (_, index) => dateOffset('2026-12-14', index - 30));
    const values: Array<number | null> = dates.map((_, index) => index < 30 ? 10 : 100);
    values[35] = null;

    const result = recentFlow(dates, values, now);

    assert.equal(result.current, 100);
    assert.equal(result.peak, null);
    assert.equal(result.signal, 'Unassessed');
  });
});

describe('hourlyRain', () => {
  it('sums a complete past rolling window', () => {
    const dates = Array.from({ length: 150 }, (_, index) =>
      new Date(now + (index - 75) * 3600000).toISOString().slice(0, 16));
    const rain = dates.map(() => 1);

    assert.equal(hourlyRain(dates, rain, 24, false, now), 24);
  });

  it('sums future hours starting after the current hour', () => {
    const dates = Array.from({ length: 150 }, (_, index) =>
      new Date(now + (index - 75) * 3600000).toISOString());
    const rain = dates.map(() => 1);

    assert.equal(hourlyRain(dates, rain, 72, true, now), 72);
  });

  it('returns null when any hour is missing, negative, or non-finite', () => {
    const dates = Array.from({ length: 150 }, (_, index) =>
      new Date(now + (index - 75) * 3600000).toISOString().slice(0, 16));
    const rain: Array<number | null> = dates.map(() => 1);

    rain[75] = null;
    assert.equal(hourlyRain(dates, rain, 24, false, now), null);
    rain[75] = -1;
    assert.equal(hourlyRain(dates, rain, 24, false, now), null);
    rain[75] = NaN;
    assert.equal(hourlyRain(dates, rain, 24, false, now), null);
  });

  it('rounds sums to one decimal place', () => {
    const dates = Array.from({ length: 150 }, (_, index) =>
      new Date(now + (index - 75) * 3600000).toISOString());
    const rain = dates.map(() => 0.333);

    assert.equal(hourlyRain(dates, rain, 3, false, now), 1);
  });
});
