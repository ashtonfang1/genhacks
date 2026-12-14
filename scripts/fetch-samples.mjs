/**
 * Rebuild the bundled sample days from Open-Meteo's archive.
 * Run: node scripts/fetch-samples.mjs
 * Output is committed so the demo works with no network.
 */
import { writeFile, mkdir } from 'node:fs/promises';

const HOURLY = 'temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation';

const samples = [
  {
    file: 'toronto-2025-06-23.json',
    place: { name: 'Toronto', region: 'Ontario, Canada', lat: 43.6532, lon: -79.3832, timezone: 'America/Toronto' },
    date: '2025-06-23',
    label: 'Sample · Toronto heat wave',
    note: 'Real archive data from the June 2025 Ontario heat wave.',
  },
  {
    file: 'phoenix-2025-07-05.json',
    place: { name: 'Phoenix', region: 'Arizona, USA', lat: 33.4484, lon: -112.074, timezone: 'America/Phoenix' },
    date: '2025-07-05',
    label: 'Sample · Phoenix extreme heat',
    note: 'Real archive data from the July 2025 Arizona heat wave.',
  },
];

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });

for (const sample of samples) {
  const params = new URLSearchParams({
    latitude: String(sample.place.lat),
    longitude: String(sample.place.lon),
    start_date: sample.date,
    end_date: sample.date,
    hourly: HOURLY,
    wind_speed_unit: 'kmh',
    timezone: sample.place.timezone,
  });
  const url = `https://archive-api.open-meteo.com/v1/archive?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${sample.file}: ${response.status}`);
  const payload = await response.json();
  const times = payload.hourly.time;
  const hours = times.map((iso, i) => ({
    hour: Number(iso.slice(11, 13)),
    temp: Math.round(payload.hourly.temperature_2m[i] * 10) / 10,
    rh: Math.round(payload.hourly.relative_humidity_2m[i]),
    wind: Math.round((payload.hourly.wind_speed_10m[i] / 3.6) * 10) / 10,
    radiation: Math.round(payload.hourly.shortwave_radiation[i]),
  }));

  const day = {
    place: sample.place,
    date: sample.date,
    label: sample.label,
    note: sample.note,
    source: 'sample',
    hours,
  };
  await writeFile(new URL(`../src/data/${sample.file}`, import.meta.url), `${JSON.stringify(day, null, 2)}\n`);
  const maxTemp = Math.max(...hours.map((h) => h.temp));
  const maxRad = Math.max(...hours.map((h) => h.radiation));
  console.log(`${sample.file}: ${hours.length} hours, max ${maxTemp} °C, peak sun ${maxRad} W/m²`);
}
