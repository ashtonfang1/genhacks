import { formatDeg, formatDelta, formatHour, formatTemp } from '../lib/format';
import { hourAt, workWbgt } from '../lib/planner';
import { usePlanner } from '../lib/store';
import HeatChart from './HeatChart';

interface Props {
  title?: string;
}

/** The curve, the limit line and a plain sentence about the selected hour. */
export default function HeatCard({ title = 'Heat load, hour by hour' }: Props) {
  const { day, options, plan, limits, selected, setSelected, units } = usePlanner();
  const limit = limits.continuous;
  const weather = hourAt(day, selected);
  const wbgt = weather ? workWbgt(weather, options.exposure) : limit;
  const row = plan.hours.find((entry) => entry.hour === Math.floor(selected));
  const over = wbgt - limit;

  const line = row
    ? row.state === 'stop'
      ? `${formatHour(row.from)} · no safe work · ${formatTemp(row.wbgt, units)} WBGT.`
      : `${formatHour(row.from)} · ${row.workMin} min work · ${row.restMin} min shade · feels ${formatTemp(row.heatIndex, units, 0)}.`
    : `${formatHour(selected)} · outside the shift · ${formatTemp(wbgt, units)} WBGT.`;

  return (
    <section className="card chart-card" aria-labelledby="heat-title">
      <div className="card-head">
        <h2 id="heat-title" className="kicker">
          {title}
        </h2>
        <div className="readout">
          <strong>{formatHour(selected)}</strong>
          <span>{formatDeg(wbgt, units)} WBGT</span>
          <em className={over > 0 ? 'is-over' : 'is-under'}>
            {over > 0 ? '+' : ''}
            {formatDelta(over, units)}
          </em>
        </div>
      </div>
      <HeatChart
        day={day}
        exposure={options.exposure}
        limit={limit}
        shift={options}
        selected={selected}
        onSelect={setSelected}
        units={units}
      />
      <div className="legend">
        <span className="legend-item">
          <i className="swatch swatch-line" /> Heat load (WBGT)
        </span>
        <span className="legend-item">
          <i className="swatch swatch-limit" /> Your limit
        </span>
        <span className="legend-item">
          <i className="swatch swatch-band" /> Shift
        </span>
        <span className="legend-hint">Drag or tap the chart</span>
      </div>
      <p className="readout-line">{line}</p>
    </section>
  );
}
