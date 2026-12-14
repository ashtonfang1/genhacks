import { describe, expect, it } from 'vitest';
import { crewMessage } from './message';
import { planShift } from './planner';
import type { PlanOptions, WeatherDay } from './types';
import toronto from '../data/toronto-2025-06-23.json';

const day = toronto as unknown as WeatherDay;
const base: PlanOptions = {
  start: 8,
  end: 16,
  workload: 'moderate',
  acclimatized: true,
  exposure: 'sun',
  crew: 4,
};

describe('crew message', () => {
  it('states the shift, the breaks, the water and the emergency line', () => {
    const plan = planShift(day, base);
    const text = crewMessage(day, base, plan, 'c');

    expect(text).toContain('HEAT PLAN');
    expect(text).toContain('08:00–16:00');
    expect(text).toContain(plan.breaks[0].minutes + ' min');
    expect(text).toContain('ml');
    expect(text).toContain('4 people');
    expect(text).toContain(plan.crewWaterL.toFixed(1));
    expect(text).toContain('Call 911');
  });

  it('writes the temperatures in the chosen units', () => {
    const plan = planShift(day, base);
    const celsius = crewMessage(day, base, plan, 'c');
    const fahrenheit = crewMessage(day, base, plan, 'f');
    expect(celsius).toContain('°C');
    expect(celsius).not.toContain('°F');
    expect(fahrenheit).toContain('°F');
    expect(fahrenheit).not.toContain('°C');
  });

  it('stays short enough for a text message', () => {
    const plan = planShift(day, base);
    const text = crewMessage(day, base, plan, 'f');
    expect(text.length).toBeLessThan(700);
  });
});
