import { formatDeg, formatHour, formatMinutes, unitSymbol } from '../lib/format';
import { usePlanner } from '../lib/store';
import type { Plan, PlanHour, Units } from '../lib/types';

interface Props {
  plan: Plan;
  selected: number;
  onSelect: (hour: number) => void;
}

function Row({
  row,
  selected,
  onSelect,
  units,
}: {
  row: PlanHour;
  selected: number;
  onSelect: (hour: number) => void;
  units: Units;
}) {
  const active = Math.floor(selected) === row.hour;
  return (
    <button
      type="button"
      className={`plan-row${active ? ' is-active' : ''}`}
      aria-current={active}
      onClick={() => onSelect(row.hour)}
    >
      <span className="plan-time">{formatHour(row.from)}</span>
      <span className={`bar${row.state === 'stop' ? ' bar-stop' : ''}`}>
        <span className="bar-work" style={{ width: `${Math.round((row.workMin / row.minutes) * 100)}%` }} />
      </span>
      <span className="plan-split">
        {row.state === 'stop' ? <em>stop work</em> : `${row.workMin} on · ${row.restMin} off`}
      </span>
      <span className={`plan-wbgt${row.wbgt > row.limit ? ' is-over' : ''}`}>{formatDeg(row.wbgt, units)}</span>
    </button>
  );
}

export default function PlanTable({ plan, selected, onSelect }: Props) {
  const { units, options } = usePlanner();

  return (
    <div className="plan">
      <div className="plan-head" aria-hidden="true">
        <span>Hour</span>
        <span>Work share, rest or stop</span>
        <span>Minutes</span>
        <span className="plan-head-wbgt">WBGT</span>
      </div>
      {plan.hours.map((row) => (
        <Row key={row.hour} row={row} selected={selected} onSelect={onSelect} units={units} />
      ))}
      <p className="plan-foot">
        Rest means shade or a cooled room, not a water break in the sun. Total on the clock:{' '}
        <strong>{formatMinutes(plan.totalWorkMin)}</strong>. Water:{' '}
        <strong>{plan.waterL.toFixed(1)} L each</strong>
        {options.crew > 1 && (
          <>
            {' '}
            · <strong>{plan.crewWaterL.toFixed(1)} L for {options.crew}</strong>
          </>
        )}
        . WBGT is in {unitSymbol(units)}.
      </p>
    </div>
  );
}
