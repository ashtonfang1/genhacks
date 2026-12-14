import { describe, expect, it } from 'vitest';
import { longestBreak, planShift, shiftBlocks, waterAdvice } from './planner';
import type { PlanOptions, WeatherDay } from './types';
import toronto from '../data/toronto-2025-06-23.json';

const day = toronto as unknown as WeatherDay;
const base: PlanOptions = {
  start: 8,
  end: 16,
  workload: 'moderate',
  acclimatized: true,
  exposure: 'sun',
  crew: 1,
};

describe('shift blocks', () => {
  it('turns the hourly split into a full set of clock blocks', () => {
    const plan = planShift(day, base);
    expect(plan.blocks.length).toBeGreaterThan(0);
    expect(plan.blocks.reduce((sum, block) => sum + block.minutes, 0)).toBe(plan.shiftMin);
    expect(plan.blocks[0].from).toBe(base.start);
    expect(plan.blocks[plan.blocks.length - 1].to).toBe(base.end);

    for (let index = 0; index < plan.blocks.length; index += 1) {
      const block = plan.blocks[index];
      expect(block.to).toBeGreaterThan(block.from);
      if (index > 0) expect(block.from).toBeCloseTo(plan.blocks[index - 1].to, 9);
    }
  });

  it('gives every break a time, a length and a drink', () => {
    const plan = planShift(day, base);
    expect(plan.breaks.length).toBe(plan.breakCount);
    expect(plan.breakCount).toBeGreaterThan(0);
    for (const block of plan.breaks) {
      expect(block.kind).toBe('rest');
      expect(block.minutes % 5).toBe(0);
      expect(block.waterMl).toBeGreaterThanOrEqual(100);
      expect(block.waterMl).toBeLessThanOrEqual(500);
      expect(block.waterMl % 50).toBe(0);
    }
  });

  it('finds the longest break at its real clock time, not the hour start', () => {
    const plan = planShift(day, base);
    const block = longestBreak(plan);
    expect(block).not.toBeNull();
    expect(block!.kind).toBe('rest');
    expect(block!.minutes).toBe(Math.max(...plan.breaks.map((entry) => entry.minutes)));
    // Work comes first inside an hour, so a real break starts after the hour.
    expect(block!.from).toBeGreaterThan(Math.floor(block!.from));
  });

  it('measures the longest unbroken work stretch', () => {
    const plan = planShift(day, base);
    const longest = Math.max(...plan.blocks.filter((block) => block.kind === 'work').map((b) => b.minutes));
    expect(plan.longestWorkMin).toBe(longest);
    expect(plan.longestWorkMin).toBeLessThanOrEqual(plan.shiftMin);
  });

  it('keeps the first block at a half-hour start', () => {
    const plan = planShift(day, { ...base, start: 8.5 });
    expect(plan.blocks[0].from).toBe(8.5);
    expect(plan.blocks[plan.blocks.length - 1].to).toBe(16);
    expect(plan.blocks.reduce((sum, block) => sum + block.minutes, 0)).toBe(plan.shiftMin);
  });

  it('merges touching blocks of the same kind', () => {
    const blocks = shiftBlocks([
      {
        hour: 8,
        from: 8,
        to: 9,
        minutes: 60,
        temp: 30,
        rh: 50,
        heatIndex: 31,
        wbgt: 26,
        wbgtRest: 24,
        limit: 28,
        workFraction: 1,
        workMin: 60,
        restMin: 0,
        state: 'ok',
      },
      {
        hour: 9,
        from: 9,
        to: 10,
        minutes: 60,
        temp: 31,
        rh: 50,
        heatIndex: 32,
        wbgt: 27,
        wbgtRest: 25,
        limit: 28,
        workFraction: 1,
        workMin: 60,
        restMin: 0,
        state: 'ok',
      },
    ]);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ kind: 'work', from: 8, to: 10, minutes: 120 });
  });
});

describe('water on a stop day', () => {
  it('still plans water when no work is possible', () => {
    const brutal: WeatherDay = {
      ...day,
      hours: day.hours.map((hour) => ({ ...hour, temp: 48, rh: 90, radiation: 800, wind: 0 })),
    };
    const plan = planShift(brutal, base);
    expect(plan.totalWorkMin).toBe(0);
    expect(plan.waterL).toBeGreaterThan(0);
    expect(waterAdvice(plan).rule).toContain('cool down');
  });
});

describe('crew totals', () => {
  it('scales water by the number of people, not the plan', () => {
    const one = planShift(day, base);
    const six = planShift(day, { ...base, crew: 6 });
    expect(six.totalWorkMin).toBe(one.totalWorkMin);
    expect(six.breakCount).toBe(one.breakCount);
    expect(six.waterL).toBe(one.waterL);
    expect(six.crewWaterL).toBeCloseTo(one.waterL * 6, 1);
    expect(six.jugs18L).toBe(Math.ceil(six.crewWaterL / 18));
  });
});
