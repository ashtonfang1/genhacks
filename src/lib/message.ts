import { WORKLOAD_LABEL } from './acgih';
import { formatDate, formatHour, formatMinutes, formatTemp } from './format';
import { EXPOSURE_LABEL } from './options';
import type { Plan, PlanOptions, Units, WeatherDay } from './types';

/**
 * The shift in one plain-text message. A foreman can send this to a crew chat
 * or read it over the radio. No app, no link, no login needed.
 */
export function crewMessage(
  day: WeatherDay,
  options: PlanOptions,
  plan: Plan,
  units: Units,
): string {
  const lines: string[] = [];
  const place = day.place.region ? `${day.place.name}, ${day.place.region}` : day.place.name;

  lines.push(`HEAT PLAN — ${formatDate(day.date)}`);
  lines.push(`${place} · ${formatHour(options.start)}–${formatHour(options.end)}`);
  lines.push(
    `${WORKLOAD_LABEL[options.workload]} work, ${EXPOSURE_LABEL[options.exposure].toLowerCase()} · limit ${formatTemp(plan.peak.limit, units)} WBGT`,
  );
  lines.push(
    plan.stopMin > 0
      ? `Work ${formatMinutes(plan.totalWorkMin)} · rest ${formatMinutes(plan.shadeRestMin)} in shade · stopped ${formatMinutes(plan.stopMin)}`
      : `Work ${formatMinutes(plan.totalWorkMin)} · rest ${formatMinutes(plan.totalRestMin)} in shade`,
  );
  lines.push(
    `Peak ${formatTemp(plan.peak.wbgt, units)} WBGT at ${formatHour(plan.peak.hour)}`,
  );
  lines.push('');

  if (plan.breaks.length > 0) {
    const water = plan.breaks[0].waterMl;
    const lengths = plan.breaks.map((block) => block.minutes);
    const shortest = Math.min(...lengths);
    const longest = Math.max(...lengths);
    const range =
      shortest === longest
        ? formatMinutes(shortest)
        : `${formatMinutes(shortest)} to ${formatMinutes(longest)}`;
    lines.push(`Breaks (shade${water ? `, ${water} ml` : ''}):`);
    lines.push(plan.breaks.map((block) => formatHour(block.from)).join(', '));
    lines.push(`Each break: ${range}.`);
  } else if (plan.stopMin >= plan.shiftMin) {
    lines.push('No safe work window today. Move the job or work in a cooled room.');
  } else if (plan.stopMin > 0) {
    lines.push('No shade breaks. Stop work during the hours below.');
  } else {
    lines.push('No breaks needed today. Drink as usual.');
  }

  const stops = plan.blocks.filter((block) => block.kind === 'stop');
  if (stops.length > 0) {
    lines.push('');
    lines.push(
      `Stop work ${stops.map((block) => `${formatHour(block.from)}–${formatHour(block.to)}`).join(', ')}: even shade is over the limit.`,
    );
  }

  lines.push('');
  lines.push(
    options.crew > 1
      ? `Water: ${plan.waterL.toFixed(1)} L each · ${plan.crewWaterL.toFixed(1)} L for ${options.crew} people.`
      : `Water: ${plan.waterL.toFixed(1)} L.`,
  );
  lines.push('Confused, collapsed or very hot? Call 911 and cool them now.');

  return lines.join('\n');
}
