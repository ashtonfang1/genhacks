import { describe, expect, it } from 'vitest';
import {
  formatDelta,
  formatDeg,
  formatTemp,
  formatTick,
  localClock,
  unitSymbol,
} from './format';

describe('temperature display', () => {
  it('keeps Celsius as it is', () => {
    expect(formatTemp(28, 'c')).toBe('28.0 °C');
    expect(formatDeg(28, 'c')).toBe('28.0°');
    expect(unitSymbol('c')).toBe('°C');
  });

  it('converts a temperature, not a difference', () => {
    expect(formatTemp(28, 'f')).toBe('82.4 °F');
    expect(formatDelta(2, 'f')).toBe('3.6 °F');
    expect(formatDelta(2, 'c')).toBe('2.0 °C');
    expect(formatDelta(-2, 'c')).toBe('-2.0 °C');
  });

  it('rounds axis labels to whole degrees', () => {
    expect(formatTick(28, 'c')).toBe('28°');
    expect(formatTick(28, 'f')).toBe('82°');
  });

  it('reads the clock in the place time zone', () => {
    const clock = localClock(new Date('2026-06-23T14:05:00Z'), 'UTC');
    expect(clock.date).toBe('2026-06-23');
    expect(clock.hour).toBeCloseTo(14 + 5 / 60, 6);
  });
});
