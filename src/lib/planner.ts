import { wbgtLimits, workFractionWithShade } from './acgih';
import { heatIndex, wbgtIndoor, wbgtShade, wbgtSun } from './psychro';
import type {
  Plan,
  PlanHour,
  PlanOptions,
  ShiftBlock,
  WeatherDay,
  WeatherHour,
  WindowOption,
  WindowSuggestion,
} from './types';

export function hourAt(day: WeatherDay, hour: number): WeatherHour | undefined {
  return day.hours.find((h) => h.hour === Math.floor(hour));
}

/** WBGT where the work happens, for the chosen exposure. */
export function workWbgt(hour: WeatherHour, exposure: PlanOptions['exposure']): number {
  if (exposure === 'sun') return wbgtSun(hour.temp, hour.rh, hour.radiation, hour.wind);
  if (exposure === 'indoor') return wbgtIndoor(hour.temp, hour.rh);
  return wbgtShade(hour.temp, hour.rh);
}

/** Rest is always taken out of the sun: shade, a cool room, or indoors. */
export function restWbgt(hour: WeatherHour, exposure: PlanOptions['exposure']): number {
  if (exposure === 'indoor') return wbgtIndoor(hour.temp, hour.rh);
  return wbgtShade(hour.temp, hour.rh);
}

/** Round down to 5 minutes: a plan may never give more work than the limit allows. */
function floor5(minutes: number): number {
  return Math.floor((minutes + 1e-6) / 5) * 5;
}

/** Drinking rule for a plan, shared by the interface and the assistant. */
export function waterAdvice(plan: Plan): { rule: string; detail: string } {
  if (plan.totalWorkMin === 0) {
    return {
      rule: 'Drink water while you cool down',
      detail: 'No work is planned, but the heat still takes water.',
    };
  }
  return drinkingRule(plan.waterPerHour);
}

/** Drinking rule for a water rate, shared by the interface and the assistant. */
export function drinkingRule(perHour: number): { rule: string; detail: string } {
  if (perHour >= 0.7) {
    return { rule: '250 ml every 20 minutes', detail: 'Small amounts, often. Do not wait for thirst.' };
  }
  if (perHour >= 0.5) {
    return { rule: '250 ml every 30 minutes', detail: 'Steady sips through the shift.' };
  }
  return { rule: 'Normal drinking water is enough', detail: 'The heat load is low today.' };
}

/** WBGT at the work spot for every hour of the day, for charts and tables. */
export function hourlyLoad(day: WeatherDay, exposure: PlanOptions['exposure']): { hour: number; wbgt: number }[] {
  return day.hours.map((hour) => ({ hour: hour.hour, wbgt: workWbgt(hour, exposure) }));
}

/** Merge touching blocks of the same kind into one readable stretch. */
function mergeBlocks(blocks: ShiftBlock[]): ShiftBlock[] {
  const merged: ShiftBlock[] = [];
  for (const block of blocks) {
    const last = merged[merged.length - 1];
    if (last && last.kind === block.kind && Math.abs(last.to - block.from) < 1e-6) {
      last.to = block.to;
      last.minutes += block.minutes;
    } else {
      merged.push({ ...block });
    }
  }
  return merged;
}

/**
 * The shift as real clock blocks. Inside each hour the work comes first, then
 * the break in shade. That is easy to remember and easy to post on a wall:
 * "work until ten to, then ten minutes in shade".
 */
export function shiftBlocks(hours: PlanHour[]): ShiftBlock[] {
  const raw: ShiftBlock[] = [];
  for (const hour of hours) {
    const workEnd = Math.round((hour.from + hour.workMin / 60) * 60) / 60;
    if (hour.workMin > 0) {
      raw.push({ kind: 'work', from: hour.from, to: workEnd, minutes: hour.workMin, waterMl: 0 });
    }
    if (hour.restMin > 0) {
      raw.push({
        kind: hour.workMin > 0 ? 'rest' : 'stop',
        from: workEnd,
        to: hour.to,
        minutes: hour.restMin,
        waterMl: 0,
      });
    }
  }
  return mergeBlocks(raw);
}

/**
 * Build the plan. Each clock hour is split into work and rest in the shade,
 * using the time-weighted average method, and rounded to 5-minute steps so it
 * can be written on a whiteboard.
 */
export function planShift(day: WeatherDay, options: PlanOptions): Plan {
  const { continuous, maxWorkFraction } = wbgtLimits(options.workload, options.acclimatized);
  const shiftMin = Math.max(15, Math.round((options.end - options.start) * 60));
  const hours: PlanHour[] = [];

  for (let h = Math.floor(options.start); h < Math.ceil(options.end); h += 1) {
    const weather = hourAt(day, h);
    if (!weather) continue;

    const from = Math.max(options.start, h);
    const to = Math.min(options.end, h + 1);
    const minutes = Math.round((to - from) * 60);
    if (minutes <= 0) continue;

    const wbgtWork = workWbgt(weather, options.exposure);
    const wbgtRest = restWbgt(weather, options.exposure);
    const workFraction = workFractionWithShade(wbgtWork, wbgtRest, options.workload, options.acclimatized);

    const workMin = workFraction <= 0 ? 0 : Math.min(minutes, floor5(minutes * workFraction));
    const restMin = minutes - workMin;
    const state: PlanHour['state'] = workFraction <= 0 ? 'stop' : workFraction >= maxWorkFraction - 0.001 ? 'ok' : 'tight';

    hours.push({
      hour: h,
      from,
      to,
      minutes,
      temp: weather.temp,
      rh: weather.rh,
      heatIndex: heatIndex(weather.temp, weather.rh),
      wbgt: wbgtWork,
      wbgtRest,
      limit: continuous,
      workFraction,
      workMin,
      restMin,
      state,
    });
  }

  const totalWorkMin = hours.reduce((sum, h) => sum + h.workMin, 0);
  const totalRestMin = hours.reduce((sum, h) => sum + h.restMin, 0);
  const aboveLimitMin = hours.reduce((sum, h) => sum + (h.wbgt > h.limit ? h.minutes : 0), 0);

  // Water need follows sweat rate, which follows the heat load, not the clock.
  // Bands sit on NIOSH's "about 1 cup every 15–20 min" for hot work and fall
  // back to ordinary drinking when the shift is cool.
  const meanWbgt =
    totalWorkMin > 0 ? hours.reduce((sum, h) => sum + h.wbgt * h.workMin, 0) / totalWorkMin : 0;
  const waterPerHour = meanWbgt >= 29 ? 0.85 : meanWbgt >= 27 ? 0.75 : meanWbgt >= 25 ? 0.55 : 0.3;

  // A person who cannot work still drinks. On a stop day, size the water by
  // the hours in the heat, not by the zero work minutes.
  const waterFromWork = (totalWorkMin / 60) * waterPerHour;
  const restWater = totalWorkMin > 0 ? 0 : (shiftMin / 60) * 0.3;
  const waterL = Math.round(Math.max(0.5, waterFromWork, restWater) * 10) / 10;
  const crewWaterL = Math.round(waterL * options.crew * 10) / 10;

  // Turn the hourly split into clock times. One cup at each break is the easy
  // rule to remember; the rest of the day's water is sipped between breaks.
  const blocks = shiftBlocks(hours);
  const breaks = blocks.filter((block) => block.kind === 'rest');
  const drinkBlocks = blocks.filter((block) => block.kind !== 'work');
  for (const block of drinkBlocks) block.waterMl = 250;

  const longestWorkMin = blocks
    .filter((block) => block.kind === 'work')
    .reduce((longest, block) => Math.max(longest, block.minutes), 0);
  const stopMin = blocks
    .filter((block) => block.kind === 'stop')
    .reduce((minutes, block) => minutes + block.minutes, 0);
  const shadeRestMin = Math.max(0, totalRestMin - stopMin);

  const fallback: PlanHour = {
    hour: Math.floor(options.start),
    from: options.start,
    to: options.end,
    minutes: shiftMin,
    temp: 0,
    rh: 0,
    heatIndex: 0,
    wbgt: 0,
    wbgtRest: 0,
    limit: continuous,
    workFraction: 0,
    workMin: 0,
    restMin: shiftMin,
    state: 'stop',
  };
  const peak = hours.reduce<PlanHour>((best, h) => (h.wbgt > best.wbgt ? h : best), fallback);

  const verdict: Plan['verdict'] =
    hours.length === 0 || totalWorkMin === 0
      ? 'stop'
      : hours.every((h) => h.state === 'ok')
        ? 'clear'
        : 'limited';

  return {
    hours,
    blocks,
    breaks,
    shiftMin,
    totalWorkMin,
    totalRestMin,
    shadeRestMin,
    stopMin,
    longestWorkMin,
    breakCount: breaks.length,
    aboveLimitMin,
    waterL,
    crewWaterL,
    jugs18L: Math.ceil(crewWaterL / 18),
    waterPerHour,
    peak,
    verdict,
  };
}

/** The longest break in the shift, for the guide and the crew brief. */
export function longestBreak(plan: Plan): ShiftBlock | null {
  return plan.breaks.reduce<ShiftBlock | null>(
    (longest, block) => (!longest || block.minutes > longest.minutes ? block : longest),
    null,
  );
}

/**
 * Try every half-hour start inside the allowed range and keep the one with the
 * most minutes on the clock. Ties go to the earlier, cooler start.
 */
export function bestWindow(day: WeatherDay, options: PlanOptions, earliest = 6, latest = 12): WindowSuggestion | null {
  const duration = options.end - options.start;
  if (duration <= 0) return null;

  let best: WindowSuggestion | null = null;
  for (let start = earliest; start <= latest; start += 0.5) {
    const end = start + duration;
    if (end > 24) break;
    const plan = planShift(day, { ...options, start, end });
    if (plan.hours.length === 0) continue;
    const share = plan.totalWorkMin / plan.shiftMin;
    const candidate: WindowSuggestion = {
      start,
      end,
      gainMin: 0,
      workShare: share,
    };
    if (!best || share > best.workShare + 0.0001) best = candidate;
  }

  if (!best) return null;
  const current = planShift(day, options);
  const moved = planShift(day, { ...options, start: best.start, end: best.end });
  best.gainMin = best.start === options.start ? 0 : moved.totalWorkMin - current.totalWorkMin;
  return best;
}

/**
 * Put the same shift at every half-hour start and rank the results by minutes
 * on the clock. Equal results keep the earliest start. Used by the Conditions
 * page, where the whole list is useful, not just the winner.
 */
export function rankedWindows(
  day: WeatherDay,
  options: PlanOptions,
  earliest = 6,
  latest = 13,
  count = 3,
): WindowOption[] {
  const duration = options.end - options.start;
  if (duration <= 0) return [];
  const current = planShift(day, options);
  const found: WindowOption[] = [];

  for (let start = earliest; start <= latest; start += 0.5) {
    const end = start + duration;
    if (end > 24) break;
    const plan = planShift(day, { ...options, start, end });
    if (plan.hours.length === 0) continue;
    found.push({
      start,
      end,
      workMin: plan.totalWorkMin,
      restMin: plan.totalRestMin,
      gainMin: plan.totalWorkMin - current.totalWorkMin,
    });
  }

  found.sort((a, b) => b.workMin - a.workMin || a.start - b.start);
  const unique: WindowOption[] = [];
  const seen = new Set<number>();
  for (const item of found) {
    if (seen.has(item.workMin)) continue;
    seen.add(item.workMin);
    unique.push(item);
    if (unique.length >= count) break;
  }
  return unique;
}
