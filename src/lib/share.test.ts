import { describe, expect, it } from 'vitest';
import { cleanHash, decodeJob, encodeJob, jobLink, sharedJobFromHash } from './share';
import type { Place, PlanOptions } from './types';

const options: PlanOptions = {
  start: 6.5,
  end: 14.5,
  workload: 'heavy',
  acclimatized: false,
  exposure: 'shade',
  crew: 7,
};
const place: Place = {
  name: 'Montréal',
  region: 'Québec',
  lat: 45.5,
  lon: -73.57,
  timezone: 'America/Toronto',
};

describe('job links', () => {
  it('carries a full job and the place', () => {
    const token = encodeJob(options, 1, place);
    expect(decodeJob(token)).toEqual({ options, sampleIndex: 1, place });
  });

  it('survives a non-ASCII place name', () => {
    const decoded = decodeJob(encodeJob(options, 0, place));
    expect(decoded?.place?.name).toBe('Montréal');
  });

  it('builds a hash link that the app can read', () => {
    const link = jobLink(options, 0, place, 'https://example.test/');
    expect(link.startsWith('https://example.test/#/plan?job=')).toBe(true);
    const hash = link.slice(link.indexOf('#'));
    expect(sharedJobFromHash(hash)?.options.crew).toBe(7);
    expect(sharedJobFromHash(hash)?.place?.name).toBe('Montréal');
  });

  it('rejects junk instead of crashing', () => {
    expect(decodeJob('not-a-token')).toBeNull();
    expect(decodeJob(btoa('{"v":2}').replace(/=+$/, ''))).toBeNull();
    expect(sharedJobFromHash('#/plan')).toBeNull();
    expect(sharedJobFromHash('#/plan?job=')).toBeNull();
  });

  it('cleans the token after opening', () => {
    expect(cleanHash('#/conditions?job=abc')).toBe('#/conditions');
    expect(cleanHash('#/plan?job=abc')).toBe('#/plan');
    expect(cleanHash('')).toBe('#/plan');
  });
});
