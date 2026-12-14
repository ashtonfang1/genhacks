/** Shared domain types. */

export type Workload = 'light' | 'moderate' | 'heavy';

/** How much direct sun the person gets. Changes the WBGT formula. */
export type Exposure = 'sun' | 'shade' | 'indoor';

/** Display units for every temperature in the app. */
export type Units = 'c' | 'f';

export interface Place {
  name: string;
  region: string;
  lat: number;
  lon: number;
  timezone: string;
}

export interface WeatherHour {
  /** Local hour of day, 0–23. */
  hour: number;
  temp: number;
  rh: number;
  /** m/s at 10 m. */
  wind: number;
  /** Global shortwave radiation, W/m². */
  radiation: number;
}

export interface WeatherDay {
  place: Place;
  /** yyyy-mm-dd, local date. */
  date: string;
  /** Human label for the day, e.g. "Sample day · 23 Jun 2025". */
  label: string;
  source: 'live' | 'sample';
  note?: string;
  hours: WeatherHour[];
}

export interface PlanOptions {
  /** Decimal hour, e.g. 8.5 = 08:30. */
  start: number;
  end: number;
  workload: Workload;
  acclimatized: boolean;
  exposure: Exposure;
  /** People on the shift. Water and shade are sized for the crew. */
  crew: number;
}

/** One hour of the shift, with the heat maths that drives the plan. */
export interface PlanHour {
  hour: number;
  /** Start and end of this row inside the shift, decimal hours. */
  from: number;
  to: number;
  /** Minutes of this hour that fall inside the shift. */
  minutes: number;
  temp: number;
  rh: number;
  heatIndex: number;
  /** WBGT where the work happens. */
  wbgt: number;
  /** WBGT where the rest happens (shade, indoor or cool room). */
  wbgtRest: number;
  /** Continuous-work WBGT limit for this workload. */
  limit: number;
  /** Allowed share of the hour on the clock, 0–1, resting in shade. */
  workFraction: number;
  workMin: number;
  restMin: number;
  state: 'ok' | 'tight' | 'stop';
}

/** A real clock block inside the shift: work, a break in shade, or a stop. */
export interface ShiftBlock {
  kind: 'work' | 'rest' | 'stop';
  from: number;
  to: number;
  minutes: number;
  /** Water to drink in this block, ml. Only for rest and stop blocks. */
  waterMl: number;
}

export interface Plan {
  hours: PlanHour[];
  /** The shift as clock blocks, with breaks in the order they happen. */
  blocks: ShiftBlock[];
  /** Only the breaks in shade. */
  breaks: ShiftBlock[];
  /** Minutes in the shift. */
  shiftMin: number;
  totalWorkMin: number;
  /** Minutes not working: shade rest plus stop time. */
  totalRestMin: number;
  /** Minutes of rest in shade. Excludes stop time, when even shade is too hot. */
  shadeRestMin: number;
  /** Minutes with no work at all because even shade rest is too hot. */
  stopMin: number;
  /** Longest unbroken work stretch, minutes. */
  longestWorkMin: number;
  breakCount: number;
  /** Minutes of the shift above the continuous limit. */
  aboveLimitMin: number;
  /** Water for one person, litres. */
  waterL: number;
  /** Water for the whole crew, litres. */
  crewWaterL: number;
  /** 18-litre water jugs to bring, rounded up. */
  jugs18L: number;
  /** Litres per hour on the clock, scaled to the mean heat load. */
  waterPerHour: number;
  /** Hottest hour of the shift. */
  peak: PlanHour;
  verdict: 'clear' | 'limited' | 'stop';
}

export interface WindowSuggestion {
  start: number;
  end: number;
  /** Work minutes gained against the current plan. */
  gainMin: number;
  workShare: number;
}

/** A full shift placed at a different start time. */
export interface WindowOption {
  start: number;
  end: number;
  workMin: number;
  restMin: number;
  /** Work minutes gained against the current plan. */
  gainMin: number;
}
