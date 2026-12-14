/** Small formatting helpers. Times are decimal hours, e.g. 8.5 → "08:30". */

import type { Units } from './types';

export function formatHour(value: number): string {
  const total = Math.round(value * 60);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatMinutes(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest === 0 ? `${h} h` : `${h} h ${rest} min`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/* ---------- temperatures ---------- */

const C_TO_F = 9 / 5;

/** Celsius value in the chosen display unit. */
export function toDisplayTemp(celsius: number, units: Units): number {
  return units === 'f' ? celsius * C_TO_F + 32 : celsius;
}

export function unitSymbol(units: Units): string {
  return units === 'f' ? '°F' : '°C';
}

/** "28.0 °C" or "82.4 °F". */
export function formatTemp(celsius: number, units: Units, digits = 1): string {
  return `${toDisplayTemp(celsius, units).toFixed(digits)} ${unitSymbol(units)}`;
}

/** "28.0°" for tight spaces where the unit is already stated. */
export function formatDeg(celsius: number, units: Units, digits = 1): string {
  return `${toDisplayTemp(celsius, units).toFixed(digits)}°`;
}

/** A temperature difference. It scales, but it has no 32 °F offset. */
export function formatDelta(deltaC: number, units: Units, digits = 1): string {
  const value = units === 'f' ? deltaC * C_TO_F : deltaC;
  return `${value.toFixed(digits)} ${unitSymbol(units)}`;
}

/** Axis labels: whole degrees, no unit. */
export function formatTick(celsius: number, units: Units): string {
  return `${Math.round(toDisplayTemp(celsius, units))}°`;
}

/** The local wall-clock time in a place, as decimal hours. */
export function localClock(date: Date, timezone: string): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '00';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour: Number(get('hour')) + Number(get('minute')) / 60,
  };
}
