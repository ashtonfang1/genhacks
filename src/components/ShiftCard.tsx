import { WORKLOAD_LABEL } from '../lib/acgih';
import { formatHour, formatMinutes, formatTemp } from '../lib/format';
import { EXPOSURE_LABEL } from '../lib/options';
import type { Plan, PlanOptions } from '../lib/types';

interface Props {
  plan: Plan;
  options: PlanOptions;
  limit: number;
  units: 'c' | 'f';
}

export default function ShiftCard({ plan, options, limit, units }: Props) {
  return (
    <aside className="shift-card" aria-label="Shift summary">
      <div className="shift-head">
        <span className="kicker">Shift card</span>
        <span className="hint">
          {formatHour(options.start)}–{formatHour(options.end)}
        </span>
      </div>
      <div className="shift-grid">
        <div>
          <strong className="accent">{formatMinutes(plan.totalWorkMin)}</strong>
          <span>on the clock</span>
        </div>
        <div>
          <strong>{formatMinutes(plan.shadeRestMin)}</strong>
          <span>in shade</span>
        </div>
        <div>
          <strong>
            {options.crew > 1 ? plan.crewWaterL.toFixed(1) : plan.waterL.toFixed(1)} L
          </strong>
          <span>{options.crew > 1 ? `water for ${options.crew}` : 'water'}</span>
        </div>
        <div>
          <strong>{plan.stopMin > 0 ? formatMinutes(plan.stopMin) : plan.breakCount}</strong>
          <span>
            {plan.stopMin > 0 ? 'stopped' : plan.breakCount === 1 ? 'break in shade' : 'breaks in shade'}
          </span>
        </div>
      </div>
      <div className="meter" aria-hidden="true">
        <span
          className="meter-limit"
          style={{ left: `${Math.min(96, Math.max(4, ((limit - 20) / 20) * 100))}%` }}
        />
        <span
          className="meter-peak"
          style={{ left: `${Math.min(98, Math.max(2, ((plan.peak.wbgt - 20) / 20) * 100))}%` }}
        />
      </div>
      <p className="shift-settings">
        {WORKLOAD_LABEL[options.workload]} work · {options.acclimatized ? 'acclimatised' : 'not acclimatised'} ·{' '}
        {EXPOSURE_LABEL[options.exposure].toLowerCase()} · limit {formatTemp(limit, units)}
      </p>
      <p className="shift-foot">
        {plan.aboveLimitMin > 0
          ? plan.totalWorkMin === 0
            ? `The heat stays above your ${formatTemp(limit, units)} limit all shift. No safe work, even in shade.`
            : `The heat is above your ${formatTemp(limit, units)} limit for ${formatMinutes(plan.aboveLimitMin)}. Shade breaks keep ${formatMinutes(plan.totalWorkMin)} of work on the clock.`
          : `All ${formatMinutes(plan.shiftMin)} stay on the clock. The heat stays under your ${formatTemp(limit, units)} limit.`}
      </p>
    </aside>
  );
}
