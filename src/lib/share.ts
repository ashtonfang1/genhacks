import { sanitizeOptions } from './options';
import type { Place, PlanOptions } from './types';

/**
 * A job that travels in a link. The link carries the settings and, for a live
 * plan, the place. It cannot carry the forecast: the new device fetches it.
 */
interface SharedPayload {
  v: 1;
  o: PlanOptions;
  s: number;
  p?: Place;
}

export interface SharedJob {
  options: PlanOptions;
  sampleIndex: number;
  place?: Place;
}

function base64Url(text: string): string {
  return btoa(encodeURIComponent(text))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, '=')));
}

function isPlace(value: unknown): value is Place {
  if (!value || typeof value !== 'object') return false;
  const place = value as Record<string, unknown>;
  return (
    typeof place.name === 'string' &&
    place.name.length > 0 &&
    typeof place.lat === 'number' &&
    Number.isFinite(place.lat) &&
    typeof place.lon === 'number' &&
    Number.isFinite(place.lon) &&
    typeof place.timezone === 'string'
  );
}

/** Encode the job for a URL. Short enough for a text message. */
export function encodeJob(options: PlanOptions, sampleIndex: number, place?: Place): string {
  const payload: SharedPayload = {
    v: 1,
    o: options,
    s: Number.isInteger(sampleIndex) && sampleIndex >= 0 ? sampleIndex : 0,
  };
  if (place) payload.p = place;
  return base64Url(JSON.stringify(payload));
}

/** Read a token back. Any broken or hostile token gives null, never a crash. */
export function decodeJob(token: string): SharedJob | null {
  try {
    const parsed = JSON.parse(fromBase64Url(token)) as Partial<SharedPayload>;
    if (!parsed || parsed.v !== 1) return null;
    const sampleIndex =
      typeof parsed.s === 'number' && Number.isInteger(parsed.s) && parsed.s >= 0 ? parsed.s : 0;
    return {
      options: sanitizeOptions(parsed.o),
      sampleIndex,
      place: isPlace(parsed.p) ? parsed.p : undefined,
    };
  } catch {
    return null;
  }
}

/** The full address for this job, ready to copy. */
export function jobLink(
  options: PlanOptions,
  sampleIndex: number,
  place?: Place,
  origin?: string,
): string {
  const base =
    origin ??
    (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '');
  return `${base}#/plan?job=${encodeJob(options, sampleIndex, place)}`;
}

/** Pull a shared job out of `#/plan?job=...`. */
export function sharedJobFromHash(hash: string): SharedJob | null {
  const question = hash.indexOf('?');
  if (question === -1) return null;
  const token = new URLSearchParams(hash.slice(question + 1)).get('job');
  if (!token) return null;
  return decodeJob(token);
}

/** Drop the token after it has been read, so a reload never restores an old job. */
export function cleanHash(hash: string): string {
  const path = hash.replace(/^#/, '').split('?')[0] || '/plan';
  return `#${path.startsWith('/') ? path : `/${path}`}`;
}
