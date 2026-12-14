import { formatHour, formatMinutes } from '../lib/format';
import type { Plan } from '../lib/types';

interface Props {
  plan: Plan;
  start: number;
  end: number;
}

const KIND_LABEL = { work: 'Work', rest: 'Shade break', stop: 'Stop work' } as const;

/**
 * The whole shift as one bar. A foreman can see at a glance where the breaks
 * land and how much of the day is work.
 */
export default function ShiftTimeline({ plan, start, end }: Props) {
  const span = Math.max(0.5, end - start);
  const marks = [0, 0.25, 0.5, 0.75, 1];
  const rest = plan.stopMin > 0
    ? `${formatMinutes(plan.shadeRestMin)} in shade, ${formatMinutes(plan.stopMin)} stopped`
    : `${formatMinutes(plan.totalRestMin)} in shade`;
  const summary = `${formatMinutes(plan.totalWorkMin)} of work and ${rest}, ${formatHour(start)} to ${formatHour(end)}.`;

  return (
    <div className="timeline" role="img" aria-label={`Shift timeline: ${summary}`}>
      <div className="timeline-bar">
        {plan.blocks.map((block, index) => (
          <span
            key={`${block.kind}-${block.from}-${index}`}
            className={`timeline-block is-${block.kind}`}
            style={{ width: `${(block.minutes / plan.shiftMin) * 100}%` }}
            title={`${KIND_LABEL[block.kind]} ${formatHour(block.from)}–${formatHour(block.to)} (${block.minutes} min)`}
          />
        ))}
      </div>
      <div className="timeline-scale" aria-hidden="true">
        {marks.map((mark) => (
          <span key={mark} className="timeline-mark">
            {formatHour(start + span * mark)}
          </span>
        ))}
      </div>
      <div className="timeline-legend">
        <span>
          <i className="swatch swatch-work" /> Work
        </span>
        <span>
          <i className="swatch swatch-rest" /> Shade
        </span>
        {plan.stopMin > 0 && (
          <span>
            <i className="swatch swatch-stop" /> Stop
          </span>
        )}
        <em>{formatMinutes(plan.longestWorkMin)} straight work at most</em>
      </div>
    </div>
  );
}
