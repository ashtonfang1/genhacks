import { Clock, Droplets } from 'lucide-react';
import { formatHour, formatMinutes } from '../lib/format';
import { usePlanner } from '../lib/store';

/**
 * The part a crew actually needs: what time to stop, for how long, and how
 * much to drink. Shade puts the break at the end of each clock hour, so the
 * times are easy to remember and easy to write on a board.
 */
export default function BreakList() {
  const { plan } = usePlanner();
  const working = plan.hours.filter((hour) => hour.state !== 'stop');
  const patterns = new Set(plan.hours.map((hour) => `${hour.workMin}/${hour.restMin}`));
  const uniform = patterns.size === 1;

  return (
    <div className="breaks">
      <div className="breaks-summary">
        <Clock size={15} aria-hidden="true" />
        <span>
          {plan.verdict === 'stop'
            ? 'No safe work in this shift. Even shade is over the limit.'
            : plan.breaks.length === 0
              ? plan.stopMin > 0
                ? 'No shade breaks. Stop work during the hours below.'
                : 'No breaks needed for this shift.'
              : uniform
                ? `Every hour: work ${formatMinutes(working[0]?.workMin ?? 0)}, then ${formatMinutes(working[0]?.restMin ?? 0)} in shade.`
                : 'The work and rest split changes as the heat rises.'}
        </span>
      </div>

      {plan.breaks.length > 0 ? (
        <ol className="break-list">
          {plan.breaks.map((block, index) => (
            <li className="break-row" key={`${block.from}-${index}`}>
              <span className="break-when">
                {formatHour(block.from)}–{formatHour(block.to)}
              </span>
              <span className="break-len">{formatMinutes(block.minutes)} in shade</span>
              {block.waterMl > 0 && (
                <span className="break-drink">
                  <Droplets size={13} aria-hidden="true" />
                  {block.waterMl} ml
                </span>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="breaks-empty">
          {plan.verdict === 'stop'
            ? 'No work is planned. Keep the crew in shade or a cool room and drink water.'
            : plan.stopMin > 0
              ? 'No shade breaks. Stop work during the hours below.'
              : 'The heat stays under your limit for the whole shift. Drink as usual and take a break when you need one.'}
        </p>
      )}

      {plan.stopMin > 0 && (
        <p className="breaks-stop">
          <strong>No work is possible for {formatMinutes(plan.stopMin)}.</strong>{' '}
          {plan.blocks
            .filter((block) => block.kind === 'stop')
            .map((block) => `${formatHour(block.from)}–${formatHour(block.to)}`)
            .join(', ')}
          : even resting in shade is over your limit. Move the job, or use a cooled room.
        </p>
      )}

      {plan.shadeRestMin > plan.shiftMin / 2 && (
        <p className="breaks-warning">
          More than half of this shift is shade rest. That is the plan, not a suggestion: do not move work into a
          break.
        </p>
      )}

      {plan.breaks.length > 0 && (
        <p className="breaks-note">
          Rest in shade or a cooled room. Start on time. The cup at each break is part of your{' '}
          {plan.waterL.toFixed(1)} L.
        </p>
      )}
    </div>
  );
}
