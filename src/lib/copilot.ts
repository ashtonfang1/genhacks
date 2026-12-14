import { WORKLOAD_LABEL } from './acgih';
import { formatHour, formatMinutes, formatTemp } from './format';
import { hourAt, planShift, waterAdvice } from './planner';
import type { Plan, PlanOptions, Units, WeatherDay, Workload } from './types';

export interface CopilotReply {
  text: string;
  /** Options the assistant changed while answering. */
  patch?: Partial<PlanOptions>;
}

function clock(hour: number): string {
  return formatHour(hour);
}

/** Rest and stop time in one phrase, so a stop day never reads as shade rest. */
function restSentence(plan: Plan): string {
  if (plan.stopMin > 0) {
    return `${formatMinutes(plan.shadeRestMin)} in shade, ${formatMinutes(plan.stopMin)} stopped`;
  }
  return `${formatMinutes(plan.totalRestMin)} in shade`;
}

function parseClock(text: string): number | null {
  const match = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);
  if (!match) return null;
  let hour = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const suffix = match[3];
  if (suffix === 'pm' && hour < 12) hour += 12;
  if (suffix === 'am' && hour === 12) hour = 0;
  if (hour > 24 || minutes > 59) return null;
  return Math.min(23.5, hour + minutes / 60);
}

function verdictSentence(day: WeatherDay, options: PlanOptions, units: Units): string {
  const plan = planShift(day, options);
  const limit = formatTemp(plan.peak.limit, units);
  const peak = formatTemp(plan.peak.wbgt, units);
  const peakHour = clock(plan.peak.hour);

  if (plan.verdict === 'clear') {
    return `No heat restriction for ${WORKLOAD_LABEL[options.workload].toLowerCase()} work at these hours. The peak is ${peak} WBGT at ${peakHour}, under your ${limit} limit.`;
  }
  if (plan.verdict === 'stop') {
    const stopHours = plan.hours.filter((h) => h.state === 'stop').map((h) => h.hour);
    if (stopHours.length === 0) return 'That shift has no hours to plan. Move the window earlier.';
    return `Stop work between ${clock(stopHours[0])} and ${clock(stopHours[stopHours.length - 1] + 1)}. Even resting in shade is above your ${limit} limit.`;
  }
  const over = formatTemp(plan.peak.wbgt - plan.peak.limit, units);
  return `${formatMinutes(plan.totalWorkMin)} on the clock and ${restSentence(plan)}. The peak is ${peak} WBGT at ${peakHour}, ${over} over your ${limit} limit.`;
}

function hourSentence(day: WeatherDay, options: PlanOptions, hour: number, units: Units): string {
  const weather = hourAt(day, hour);
  const plan = planShift(day, options);
  const row = plan.hours.find((h) => h.hour === Math.floor(hour));
  if (!weather || !row)
    return `That hour is outside the shift. The shift runs ${clock(options.start)} to ${clock(options.end)}.`;
  if (row.state === 'stop')
    return `At ${clock(hour)} the heat load is ${formatTemp(row.wbgt, units)} WBGT. Even with shade rest you cannot work. Move this hour to a cooled room or move the job.`;
  return `At ${clock(hour)} the heat load is ${formatTemp(row.wbgt, units)} WBGT, against your ${formatTemp(row.limit, units)} limit. Work ${row.workMin} min, rest ${row.restMin} min in shade.`;
}

const FALLBACK =
  'I can change the plan: ask for a start time ("start at 6"), a workload ("make it light"), shade ("we work indoors"), water, or a single hour ("what about 3pm?").';

/** Answer a question about the current plan, with numbers from the engine. */
export function askShade(
  question: string,
  day: WeatherDay,
  options: PlanOptions,
  units: Units = 'c',
): CopilotReply {
  const q = question.toLowerCase().trim();
  if (!q) return { text: FALLBACK };

  const plan = planShift(day, options);

  if (/(water|drink|hydrat|fluid)/.test(q)) {
    const cups = Math.round((plan.waterL * 1000) / 250);
    const drink = waterAdvice(plan);
    const crew =
      options.crew > 1
        ? ` The crew of ${options.crew} needs ${plan.crewWaterL.toFixed(1)} L in total.`
        : '';
    return {
      text: `Plan ${plan.waterL.toFixed(1)} L of water for ${formatMinutes(plan.totalWorkMin)} of work — about ${cups} cups of 250 ml. ${drink.rule}. ${drink.detail}${crew}`,
    };
  }

  if (/(break|rest)/.test(q)) {
    if (plan.breakCount === 0) {
      return {
        text:
          plan.verdict === 'stop'
            ? 'No shade breaks: there is no safe work window. Even resting in shade is over your limit. Move the job or use a cooled room.'
            : plan.stopMin > 0
              ? `No shade breaks. Stop work for ${formatMinutes(plan.stopMin)}: even shade is over the limit.`
              : 'No breaks are needed for this shift. The heat stays under your limit, so drink as usual and rest when you need to.',
      };
    }
    const water = plan.breaks[0].waterMl;
    const lengths = plan.breaks.map((block) => block.minutes);
    const shortest = Math.min(...lengths);
    const longest = Math.max(...lengths);
    const each =
      shortest === longest
        ? formatMinutes(shortest) + ' each'
        : `${formatMinutes(shortest)} to ${formatMinutes(longest)} each`;
    return {
      text: `You get ${plan.breakCount} ${plan.breakCount === 1 ? 'break' : 'breaks'} in shade, ${each}, starting at ${plan.breaks.map((block) => formatHour(block.from)).join(', ')}. Drink about ${water} ml at each one. Start them on time.`,
    };
  }

  if (/acclimat/.test(q)) {
    const off = /not|non|un|without|no /.test(q) && !/what if|how much|worth/.test(q);
    const alt = planShift(day, { ...options, acclimatized: !options.acclimatized });
    const diff = plan.totalWorkMin - alt.totalWorkMin;
    const line =
      diff === 0
        ? 'Acclimatisation does not change the total today, because the plan is already at the floor or the ceiling.'
        : `Acclimatisation is worth ${formatMinutes(Math.abs(diff))} of work on this shift.`;
    const text = `${line} Acclimatised: ${formatMinutes(plan.totalWorkMin)} on the clock. Not acclimatised: ${formatMinutes(alt.totalWorkMin)}, with a ${formatTemp(alt.peak.limit, units)} limit instead of ${formatTemp(plan.peak.limit, units)}.`;
    return off ? { text, patch: { acclimatized: false } } : { text };
  }

  if (/(shade|indoor|inside|sun)/.test(q) && !/rest/.test(q)) {
    const exposure = /indoor|inside/.test(q) ? 'indoor' : /shade/.test(q) ? 'shade' : 'sun';
    const next = planShift(day, { ...options, exposure });
    const gain = next.totalWorkMin - plan.totalWorkMin;
    const text =
      exposure === 'sun'
        ? `Moving into the sun removes ${formatMinutes(Math.abs(gain))} of work from this shift. The plan now assumes direct sun.`
        : exposure === 'indoor'
          ? `Indoors there is no shade to escape to, so rest must happen in a cooled room. On the clock: ${formatMinutes(next.totalWorkMin)}.`
          : `Shade is worth ${formatMinutes(Math.max(0, gain))} of work today. On the clock: ${formatMinutes(next.totalWorkMin)}.`;
    return { text, patch: { exposure } };
  }

  if (/(heavy|harder|light|lighter|workload|intensity)/.test(q)) {
    const workload: Workload = /light/.test(q) ? 'light' : /heavy|harder/.test(q) ? 'heavy' : 'moderate';
    const next = planShift(day, { ...options, workload });
    return {
      text: `${WORKLOAD_LABEL[workload]} work has a ${formatTemp(next.peak.limit, units)} WBGT limit. That gives ${formatMinutes(next.totalWorkMin)} on the clock for this shift.`,
      patch: { workload },
    };
  }

  if (/(start|begin|kick off|earlier|later|shift|hours)/.test(q)) {
    const duration = options.end - options.start;
    let start: number | null = parseClock(q);
    if (start === null && /earlier/.test(q)) start = Math.max(0, options.start - 1);
    if (start === null && /later/.test(q)) start = Math.min(24 - duration, options.start + 1);
    if (start === null) {
      return {
        text: `The shift is ${clock(options.start)} to ${clock(options.end)}. Say a new start time, for example "start at 6:30".`,
      };
    }
    const end = Math.min(24, start + duration);
    if (end - start < 0.5) return { text: 'That start time leaves no room for the shift. Pick a time before 23:30.' };
    const next = planShift(day, { ...options, start, end });
    const gain = next.totalWorkMin - plan.totalWorkMin;
    const tail =
      Math.abs(gain) < 5
        ? 'That is about the same amount of work.'
        : gain > 0
          ? `That adds ${formatMinutes(gain)} on the clock.`
          : `That costs ${formatMinutes(Math.abs(gain))} on the clock.`;
    return {
      text: `Moved to ${clock(start)}–${clock(end)}. ${formatMinutes(next.totalWorkMin)} of work, ${restSentence(next)}. ${tail}`,
      patch: { start, end },
    };
  }

  if (/(why|how|wbgt|formula|calc|method)/.test(q)) {
    return {
      text: `WBGT combines air temperature, humidity, sun and wind into one number. Shade estimates it from the hourly forecast, then compares a time-weighted average against the ACGIH limit of ${formatTemp(plan.peak.limit, units)} for ${WORKLOAD_LABEL[options.workload].toLowerCase()} work. Rest in shade is cooler, so it buys back minutes.`,
    };
  }

  if (/(safe|ok|okay|fine|should we|can we|go ahead|risk)/.test(q)) {
    return { text: verdictSentence(day, options, units) };
  }

  const asked = parseClock(q);
  if (asked !== null && /(what|how|at|about|by|during)/.test(q)) {
    return { text: hourSentence(day, options, asked, units) };
  }

  if (/(plan|summary|today|total)/.test(q)) {
    return { text: verdictSentence(day, options, units) };
  }

  if (asked !== null && hourAt(day, asked)) {
    return { text: hourSentence(day, options, asked, units) };
  }

  return { text: FALLBACK };
}
