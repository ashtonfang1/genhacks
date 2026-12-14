import { describe, expect, it } from 'vitest';
import { DEFAULT_OPTIONS, sanitizeOptions } from './options';

describe('job options', () => {
  it('returns the defaults for junk', () => {
    expect(sanitizeOptions(null)).toEqual(DEFAULT_OPTIONS);
    expect(sanitizeOptions('nonsense')).toEqual(DEFAULT_OPTIONS);
    expect(sanitizeOptions({})).toEqual(DEFAULT_OPTIONS);
  });

  it('keeps a valid saved job', () => {
    const saved = {
      start: 6.5,
      end: 14.5,
      workload: 'heavy',
      acclimatized: false,
      exposure: 'shade',
      crew: 1,
    };
    expect(sanitizeOptions(saved)).toEqual(saved);
  });

  it('keeps a crew size in range and drops fractions', () => {
    expect(sanitizeOptions({ crew: 4 }).crew).toBe(4);
    expect(sanitizeOptions({ crew: 3.6 }).crew).toBe(4);
    expect(sanitizeOptions({ crew: 0 }).crew).toBe(1);
    expect(sanitizeOptions({ crew: 500 }).crew).toBe(40);
    expect(sanitizeOptions({ crew: 'many' }).crew).toBe(1);
  });

  it('clamps a broken shift and drops unknown values', () => {
    const fixed = sanitizeOptions({
      start: 23,
      end: 3,
      workload: 'extreme',
      acclimatized: 'yes',
      exposure: 'moon',
    });
    expect(fixed.start).toBe(23);
    expect(fixed.end).toBe(23.5);
    expect(fixed.workload).toBe('moderate');
    expect(fixed.acclimatized).toBe(true);
    expect(fixed.exposure).toBe('sun');
  });

  it('rounds times to half hours', () => {
    const fixed = sanitizeOptions({ start: 8.26, end: 16.4 });
    expect(fixed.start).toBe(8.5);
    expect(fixed.end).toBe(16.5);
  });
});
