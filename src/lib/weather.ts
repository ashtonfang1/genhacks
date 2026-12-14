import type { Place, WeatherDay, WeatherHour } from './types';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';

const HOURLY = 'temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation';

interface OpenMeteoHourly {
  time?: string[];
  temperature_2m?: (number | null)[];
  relative_humidity_2m?: (number | null)[];
  wind_speed_10m?: (number | null)[];
  shortwave_radiation?: (number | null)[];
}

interface OpenMeteoResponse {
  timezone?: string;
  hourly?: OpenMeteoHourly;
  error?: boolean;
  reason?: string;
}

function toHours(payload: OpenMeteoHourly, date?: string): WeatherHour[] {
  const times = payload.time ?? [];
  const hours: WeatherHour[] = [];
  for (let i = 0; i < times.length; i += 1) {
    const iso = times[i];
    const day = iso.slice(0, 10);
    if (date && day !== date) continue;
    const temp = payload.temperature_2m?.[i];
    const rh = payload.relative_humidity_2m?.[i];
    if (temp === null || temp === undefined || rh === null || rh === undefined) continue;
    hours.push({
      hour: Number(iso.slice(11, 13)),
      temp,
      rh,
      wind: (payload.wind_speed_10m?.[i] ?? 0) / 3.6,
      radiation: Math.max(0, payload.shortwave_radiation?.[i] ?? 0),
    });
  }
  return hours.sort((a, b) => a.hour - b.hour);
}

export function localDateISO(now = new Date(), timezone?: string): string {
  if (!timezone) {
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
  }
  // en-CA gives yyyy-mm-dd directly.
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);
}

export async function fetchForecast(place: Place): Promise<WeatherDay> {
  const params = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    hourly: HOURLY,
    wind_speed_unit: 'kmh',
    timezone: 'auto',
    forecast_days: '3',
  });
  const response = await fetch(`${FORECAST_URL}?${params.toString()}`);
  const data = (await response.json()) as OpenMeteoResponse;
  if (!response.ok || data.error) throw new Error(data.reason ?? `Forecast request failed (${response.status})`);

  const timezone = data.timezone ?? place.timezone;
  const date = localDateISO(new Date(), timezone);
  const hours = toHours(data.hourly ?? {}, date);
  if (hours.length < 12) throw new Error('The forecast did not include a full day of hours.');

  return {
    place: { ...place, timezone },
    date,
    label: 'Live forecast',
    source: 'live',
    hours,
    note: 'Open-Meteo forecast, hourly, interpolated to the local time zone.',
  };
}

export interface GeoResult extends Place {
  country: string;
}

export async function searchPlaces(query: string): Promise<GeoResult[]> {
  const params = new URLSearchParams({
    name: query,
    count: '6',
    language: 'en',
    format: 'json',
  });
  const response = await fetch(`${GEOCODE_URL}?${params.toString()}`);
  if (!response.ok) throw new Error('Place search failed.');
  const data = (await response.json()) as {
    results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone: string }[];
  };
  return (data.results ?? []).map((r) => ({
    name: r.name,
    region: r.admin1 ?? '',
    country: r.country ?? '',
    lat: r.latitude,
    lon: r.longitude,
    timezone: r.timezone,
  }));
}
