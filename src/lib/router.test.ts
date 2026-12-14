import { describe, expect, it } from 'vitest';
import { readPath } from './router';

describe('hash paths', () => {
  it('defaults to the plan', () => {
    expect(readPath('')).toBe('/plan');
    expect(readPath('#')).toBe('/plan');
    expect(readPath('#/')).toBe('/plan');
  });

  it('normalises a trailing slash', () => {
    expect(readPath('#/job/')).toBe('/job');
    expect(readPath('#/method///')).toBe('/method');
  });

  it('drops a query string', () => {
    expect(readPath('#/conditions?x=1')).toBe('/conditions');
  });

  it('adds a missing leading slash', () => {
    expect(readPath('#guide')).toBe('/guide');
  });
});
