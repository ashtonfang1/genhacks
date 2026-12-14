import { describe, expect, it } from 'vitest';
import { heatIndex, wetBulb, wbgtShade, wbgtSun } from './psychro';
import { wbgtLimits, workFractionWithShade } from './acgih';
import { bestWindow, planShift, rankedWindows, workWbgt } from './planner';
import type { PlanOptions, WeatherDay } from './types';
import toronto from '../data/toronto-2025-06-23.json';
import phoenix from '../data/phoenix-2025-07-05.json';

const day = toronto as unknown as WeatherDay;
const phoenixDay = phoenix as unknown as WeatherDay;
const base: PlanOptions = {
  start: 8,
  end: 16,
  workload: 'moderate',
  acclimatized: true,
  exposure: 'sun',
  crew: 1,
};

describe('psychrometry', () => {
  it('matches the Stull wet-bulb reference value', () => {
    // 30 °C and 50 % RH: Stull's fit gives about 22.3 °C.
    expect(wetBulb(30, 50)).toBeGreaterThan(21.7);
    expect(wetBulb(30, 50)).toBeLessThan(22.9);
  });

  it('never reports a wet bulb above the air temperature', () => {
    const cases = [
      [0, 10],
      [20, 90],
      [35, 99],
      [45, 5],
    ];
    for (const [t, rh] of cases) {
      expect(wetBulb(t, rh)).toBeLessThanOrEqual(t + 1e-9);
    }
  });

  it('reproduces the NWS heat index example', () => {
    // 90 °F / 70 % RH → about 106 °F (41.1 °C).
    const value = heatIndex(32.222, 70);
    expect(value).toBeGreaterThan(39.5);
    expect(value).toBeLessThan(42.5);
  });

  it('builds shade WBGT with the ISO 7243 weights', () => {
    const t = 34;
    const rh = 45;
    expect(wbgtShade(t, rh)).toBeCloseTo(0.7 * wetBulb(t, rh) + 0.3 * t, 6);
  });

  it('keeps outdoor WBGT in a physical range and grows with sun', () => {
    const lowSun = wbgtSun(30, 50, 200, 2);
    const highSun = wbgtSun(30, 50, 800, 2);
    expect(highSun).toBeGreaterThan(lowSun);
    expect(highSun).toBeLessThan(30); // WBGT in sun stays below air temp at this humidity
    expect(highSun).toBeGreaterThan(26);
    expect(wbgtSun(30, 50, 800, 6)).toBeLessThan(highSun);
  });
});

describe('ACGIH limits', () => {
  it('uses 28.0 °C for acclimatised moderate work', () => {
    expect(wbgtLimits('moderate', true).continuous).toBe(28);
    expect(wbgtLimits('moderate', false).continuous).toBe(25);
  });

  it('never allows continuous heavy work', () => {
    expect(wbgtLimits('heavy', true).maxWorkFraction).toBe(0.75);
  });

  it('carries the published screening rows', () => {
    expect(wbgtLimits('moderate', true).row).toEqual([28, 29, 30, 31.5]);
    expect(wbgtLimits('moderate', false).row).toEqual([25, 26, 27, 29]);
    expect(wbgtLimits('heavy', true).row).toEqual([null, 27.5, 29, 30.5]);
  });

  it('turns shade rest into extra work minutes', () => {
    const withShade = workFractionWithShade(33, 27, 'moderate', true);
    const withoutShade = workFractionWithShade(33, 33, 'moderate', true);
    expect(withShade).toBeGreaterThan(withoutShade);
    expect(withoutShade).toBe(0);
    expect(withShade).toBeCloseTo((28 - 27) / (33 - 27), 6);
  });

  it('stops work when even the rest spot is over the limit', () => {
    expect(workFractionWithShade(34, 29, 'moderate', true)).toBe(0);
  });
});

describe('plan', () => {
  it('accounts for every minute of the shift', () => {
    const plan = planShift(day, base);
    expect(plan.hours.reduce((sum, h) => sum + h.minutes, 0)).toBe(480);
    for (const hour of plan.hours) {
      expect(hour.workMin + hour.restMin).toBe(hour.minutes);
      expect(hour.workMin).toBeGreaterThanOrEqual(0);
      expect(hour.restMin).toBeGreaterThanOrEqual(0);
      expect(hour.workMin % 5).toBe(0);
    }
    expect(plan.totalWorkMin + plan.totalRestMin).toBe(plan.shiftMin);
  });

  it('cuts the shift on a real heat wave but keeps some work', () => {
    const plan = planShift(day, base);
    expect(plan.verdict).toBe('limited');
    expect(plan.totalWorkMin).toBeGreaterThan(120);
    expect(plan.totalWorkMin).toBeLessThan(480);
    expect(plan.peak.wbgt).toBeGreaterThan(plan.peak.limit);
    expect(plan.waterL).toBeGreaterThan(0);
  });

  it('gives more work to light work than heavy work', () => {
    const light = planShift(day, { ...base, workload: 'light' });
    const heavy = planShift(day, { ...base, workload: 'heavy' });
    expect(light.totalWorkMin).toBeGreaterThan(heavy.totalWorkMin);
  });

  it('gives less work to a worker who is not acclimatised', () => {
    const used = planShift(day, base);
    const fresh = planShift(day, { ...base, acclimatized: false });
    expect(fresh.totalWorkMin).toBeLessThan(used.totalWorkMin);
  });

  it('treats an indoor job as having no shade escape', () => {
    const plan = planShift(day, { ...base, exposure: 'indoor' });
    for (const hour of plan.hours) {
      expect(hour.wbgtRest).toBeCloseTo(hour.wbgt, 6);
    }
  });

  it('recommends a window with at least as much work as the current one', () => {
    const current = planShift(day, base);
    const best = bestWindow(day, base);
    expect(best).not.toBeNull();
    const bestPlan = planShift(day, { ...base, start: best!.start, end: best!.end });
    expect(bestPlan.totalWorkMin).toBeGreaterThanOrEqual(current.totalWorkMin);
    expect(best!.start).toBeLessThanOrEqual(12);
  });

  it('ranks start windows by work minutes', () => {
    const current = planShift(day, base);
    const windows = rankedWindows(day, base);
    expect(windows.length).toBe(3);
    for (let i = 1; i < windows.length; i += 1) {
      expect(windows[i - 1].workMin).toBeGreaterThanOrEqual(windows[i].workMin);
    }
    expect(windows[0].workMin).toBeGreaterThanOrEqual(current.totalWorkMin);
    for (const window of windows) {
      expect(window.end - window.start).toBeCloseTo(base.end - base.start, 9);
      expect(window.start).toBeGreaterThanOrEqual(6);
      expect(window.end).toBeLessThanOrEqual(24);
      expect(window.gainMin).toBe(window.workMin - current.totalWorkMin);
    }
  });

  it('scales water to the heat load, not just the clock', () => {
    const cold: WeatherDay = {
      place: { name: 'Cold test', region: '', lat: 0, lon: 0, timezone: 'UTC' },
      date: '2026-12-13',
      label: 'cold',
      source: 'sample',
      hours: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        temp: 8,
        rh: 60,
        wind: 2,
        radiation: hour > 8 && hour < 16 ? 120 : 0,
      })),
    };
    const cool = planShift(cold, base);
    expect(cool.verdict).toBe('clear');
    expect(cool.totalWorkMin).toBe(480);
    expect(cool.waterPerHour).toBe(0.3);
    expect(cool.waterL).toBeLessThan(3);
    expect(planShift(day, base).waterPerHour).toBeGreaterThan(cool.waterPerHour);
  });

  it('never plans a working hour above its limit', () => {
    const workloads = ['light', 'moderate', 'heavy'] as const;
    const exposures = ['sun', 'shade', 'indoor'] as const;
    for (const sample of [day, phoenixDay]) {
      for (const workload of workloads) {
        for (const exposure of exposures) {
          for (const acclimatized of [true, false]) {
            const plan = planShift(sample, { ...base, workload, exposure, acclimatized });
            for (const row of plan.hours) {
              if (row.state === 'stop') continue;
              const share = row.workMin / row.minutes;
              const twa = share * row.wbgt + (1 - share) * row.wbgtRest;
              expect(twa).toBeLessThanOrEqual(row.limit + 1e-9);
            }
          }
        }
      }
    }
  });

  it('separates shade rest from stop time on a stop day', () => {
    const plan = planShift(phoenixDay, {
      ...base,
      start: 12,
      end: 16,
      workload: 'heavy',
      acclimatized: false,
    });
    expect(plan.verdict).toBe('stop');
    expect(plan.totalWorkMin).toBe(0);
    expect(plan.stopMin).toBe(240);
    expect(plan.shadeRestMin).toBe(0);
    expect(plan.totalRestMin).toBe(240);
  });

  it('starts a partial first hour at its real time', () => {
    const plan = planShift(day, { ...base, start: 8.5, end: 16 });
    expect(plan.hours[0].from).toBe(8.5);
    expect(plan.hours[0].minutes).toBe(30);
    expect(plan.hours[plan.hours.length - 1].to).toBe(16);
  });

  it('keeps WBGT below air temperature in the sun at high humidity', () => {
    const wet = day.hours.find((h) => h.hour === 15)!;
    expect(workWbgt(wet, 'sun')).toBeLessThan(wet.temp + 0.5);
  });
});
