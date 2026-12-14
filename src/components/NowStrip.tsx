import { useEffect, useState } from 'react';
import { formatHour, formatMinutes, formatTemp, localClock } from '../lib/format';
import { hourAt, workWbgt } from '../lib/planner';
import { usePlanner } from '../lib/store';

/**
 * Only for a live day that is today: where the shift is right now, and what
 * the crew should be doing. A plan is useful after 08:00 too.
 */
export default function NowStrip() {
  const { day, options, plan, units } = usePlanner();
  const [now, setNow] = useState(() => localClock(new Date(), day.place.timezone));

  useEffect(() => {
    setNow(localClock(new Date(), day.place.timezone));
    const timer = setInterval(() => setNow(localClock(new Date(), day.place.timezone)), 30000);
    return () => clearInterval(timer);
  }, [day.place.timezone, day.date]);

  if (day.source !== 'live' || now.date !== day.date) return null;

  const nowHour = now.hour;
  const current = plan.blocks.find((block) => nowHour >= block.from && nowHour < block.to);
  const nextBreak = plan.breaks.find((block) => block.from > nowHour);
  const weather = hourAt(day, Math.floor(nowHour));
  const currentWbgt = weather ? workWbgt(weather, options.exposure) : null;

  let text: string;
  let action: 'work' | 'rest' | 'stop' | 'wait' | 'done' = 'work';

  if (nowHour < options.start) {
    action = 'wait';
    text = `Shift starts at ${formatHour(options.start)}, ${formatMinutes((options.start - nowHour) * 60)} from now.`;
  } else if (nowHour >= options.end) {
    action = 'done';
    text = 'The shift is over. Check the crew for symptoms before they go home.';
  } else if (current?.kind === 'rest') {
    action = 'rest';
    text = `In shade until ${formatHour(current.to)} (${formatMinutes((current.to - nowHour) * 60)} left). Drink ${current.waterMl} ml.`;
  } else if (current?.kind === 'stop') {
    action = 'stop';
    text = `Stop work until ${formatHour(current.to)}. Even shade is over your limit.`;
  } else if (current) {
    action = 'work';
    const endsInBreak = nextBreak && Math.abs(current.to - nextBreak.from) < 0.02;
    text = `Work until ${formatHour(current.to)}.${
      endsInBreak
        ? ` Next break in ${formatMinutes((current.to - nowHour) * 60)}.`
        : plan.breakCount === 0
          ? ' The heat stays under your limit.'
          : ' Follow the plan below.'
    }`;
  } else {
    text = 'Outside the planned hours. Follow the break times below.';
  }

  return (
    <aside className={`now-strip is-${action}`} aria-label="Right now">
      <span className="now-clock">Now {formatHour(nowHour)}</span>
      <span className="now-text">{text}</span>
      {nextBreak && nowHour < options.end && (
        <span className="now-next">Next break {formatHour(nextBreak.from)}</span>
      )}
      {currentWbgt !== null && <span className="now-temp">{formatTemp(currentWbgt, units)} WBGT</span>}
    </aside>
  );
}
