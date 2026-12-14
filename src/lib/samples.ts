import torontoRaw from '../data/toronto-2025-06-23.json';
import phoenixRaw from '../data/phoenix-2025-07-05.json';
import type { WeatherDay } from './types';

export const SAMPLES: WeatherDay[] = [torontoRaw as unknown as WeatherDay, phoenixRaw as unknown as WeatherDay];

export const DEFAULT_SAMPLE = SAMPLES[0];
