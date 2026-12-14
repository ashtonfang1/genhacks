import { useMemo } from 'react';
import { Flame, ShieldAlert, Sun, Thermometer } from 'lucide-react';
import HeatCard from '../components/HeatCard';
import NextLinks from '../components/NextLinks';
import { WORKLOAD_LABEL } from '../lib/acgih';
import { formatDate, formatDeg, formatDelta, formatHour, formatMinutes, formatTemp } from '../lib/format';
import { rankedWindows, workWbgt } from '../lib/planner';
import { heatIndex, wbgtIndoor, wbgtShade, wbgtSun } from '../lib/psychro';
import { usePlanner } from '../lib/store';

export default function ConditionsPage() {
  const { day, options, limits, applyPatch, plan, units } = usePlanner();
  const limit = limits.continuous;

  const rows = useMemo(
    () =>
      day.hours.map((hour) => {
        const planHour = plan.hours.find((entry) => entry.hour === hour.hour);
        return {
          hour: hour.hour,
          temp: hour.temp,
          rh: hour.rh,
          sun: wbgtSun(hour.temp, hour.rh, hour.radiation, hour.wind),
          shade: wbgtShade(hour.temp, hour.rh),
          indoor: wbgtIndoor(hour.temp, hour.rh),
          feels: heatIndex(hour.temp, hour.rh),
          workMin: planHour?.workMin ?? 0,
          restMin: planHour?.restMin ?? 0,
          stopped: planHour?.state === 'stop',
          inShift: hour.hour + 1 > options.start && hour.hour < options.end,
        };
      }),
    [day, options.start, options.end, plan.hours],
  );

  const valueOf = (row: (typeof rows)[number]) =>
    options.exposure === 'sun' ? row.sun : options.exposure === 'shade' ? row.shade : row.indoor;

  const peak = rows.reduce((a, b) => (valueOf(b) > valueOf(a) ? b : a), rows[0]);
  const peakTemp = rows.reduce((a, b) => (b.temp > a.temp ? b : a), rows[0]);
  const overHours = rows.filter((row) => valueOf(row) > limit).length;
  const windows = useMemo(() => rankedWindows(day, options), [day, options]);

  // Two full hours with the lowest heat load inside the shift. The best slot
  // for the heaviest task, not just the coolest hour of the whole day.
  const coolest = useMemo(() => {
    const inside = day.hours.filter(
      (hour) => hour.hour >= Math.ceil(options.start) && hour.hour + 1 <= options.end,
    );
    if (inside.length < 2) return null;
    let best: { from: number; to: number; mean: number } | null = null;
    for (let index = 0; index < inside.length - 1; index += 1) {
      const first = workWbgt(inside[index], options.exposure);
      const second = workWbgt(inside[index + 1], options.exposure);
      const mean = (first + second) / 2;
      if (!best || mean < best.mean) {
        best = { from: inside[index].hour, to: inside[index + 1].hour + 1, mean };
      }
    }
    return best;
  }, [day, options.start, options.end, options.exposure]);

  const shadeGap = rows.reduce(
    (best, row) => (row.sun - row.shade > best.diff ? { diff: row.sun - row.shade, hour: row.hour } : best),
    { diff: rows[0].sun - rows[0].shade, hour: rows[0].hour },
  );

  return (
    <div className="stack">
      <section className="page-head">
        <p className="eyebrow">
          02 / Conditions · {day.place.name} · {formatDate(day.date)}
        </p>
        <h1>The heat, hour by hour.</h1>
        <p className="lead">
          The hottest hour is {formatHour(peak.hour)} at {formatTemp(valueOf(peak), units)} WBGT. Your limit is{' '}
          {formatTemp(limit, units)} for {WORKLOAD_LABEL[options.workload].toLowerCase()} work.{' '}
          {overHours === 0
            ? 'No hour of the day is over it.'
            : `${overHours} ${overHours === 1 ? 'hour of the day is' : 'hours of the day are'} over it.`}
        </p>
      </section>

      <div className="stat-strip">
        <div className="stat">
          <span className="stat-icon" aria-hidden="true">
            <Thermometer size={17} />
          </span>
          <strong>{formatTemp(peakTemp.temp, units)}</strong>
          <span>peak air, at {formatHour(peakTemp.hour)}</span>
        </div>
        <div className="stat">
          <span className="stat-icon" aria-hidden="true">
            <Sun size={17} />
          </span>
          <strong>{formatTemp(valueOf(peak), units)}</strong>
          <span>peak heat load, WBGT</span>
        </div>
        <div className="stat">
          <span className="stat-icon" aria-hidden="true">
            <ShieldAlert size={17} />
          </span>
          <strong>{formatTemp(limit, units)}</strong>
          <span>your limit</span>
        </div>
        <div className="stat">
          <span className="stat-icon" aria-hidden="true">
            <Flame size={17} />
          </span>
          <strong>{overHours}</strong>
          <span>
            {overHours === 1 ? 'hour of the day over the limit' : 'hours of the day over the limit'}
          </span>
        </div>
      </div>

      <div className="fact-grid">
        {coolest && (
          <div className="fact">
            <span className="label">Coolest two hours</span>
            <strong>
              {formatHour(coolest.from)}–{formatHour(coolest.to)}
            </strong>
            <p>{formatTemp(coolest.mean, units)} average. Put the heaviest task here, if the job allows it.</p>
          </div>
        )}
        <div className="fact">
          <span className="label">Shade is worth</span>
          <strong>{formatDelta(shadeGap.diff, units)}</strong>
          <p>
            at {formatHour(shadeGap.hour)}, between work in sun and rest in shade. That is why the break spot
            matters.
          </p>
        </div>
      </div>

      <HeatCard />

      <section className="card" aria-labelledby="windows-title">
        <div className="card-head">
          <h2 id="windows-title" className="kicker">
            Better start times
          </h2>
          <span className="hint">Same shift length, different start</span>
        </div>

        {windows.length === 0 ? (
          <p className="readout-line">No full shift fits inside a single day for these hours.</p>
        ) : (
          <div className="window-list">
            {windows.map((window) => {
              const current = Math.abs(window.start - options.start) < 0.01;
              return (
                <div className={`window${current ? ' is-current' : ''}`} key={window.start}>
                  <span className="window-when">
                    {formatHour(window.start)}–{formatHour(window.end)}
                  </span>
                  <span className="window-mid">
                    <strong>{formatMinutes(window.workMin)} on the clock</strong>
                    <span>
                      {current
                        ? 'This is the shift now.'
                        : window.gainMin > 0
                          ? `+${formatMinutes(window.gainMin)} against now`
                          : window.gainMin < 0
                            ? `−${formatMinutes(Math.abs(window.gainMin))} against now`
                            : 'The same as now'}
                    </span>
                  </span>
                  {current ? (
                    <span className="window-badge">Now</span>
                  ) : (
                    <button
                      type="button"
                      className="btn-mini"
                      onClick={() => applyPatch({ start: window.start, end: window.end })}
                    >
                      Use
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <p className="table-note">
          Shade tests every half-hour start from 06:00. Ties go to the earlier, cooler start.
        </p>
      </section>

      <section className="card" aria-labelledby="table-title">
        <div className="card-head">
          <h2 id="table-title" className="kicker">
            Every hour
          </h2>
          <span className="hint">Shift hours are marked</span>
        </div>
        <p className="table-swipe">Swipe the table for every column →</p>
        <div className="table-scroll">
          <table className="data-table" aria-label="Hourly weather, heat load and the plan">
            <thead>
              <tr>
                <th scope="col">Hour</th>
                <th scope="col">Air</th>
                <th scope="col">Humidity</th>
                <th scope="col">Feels like</th>
                <th scope="col">In sun</th>
                <th scope="col">In shade</th>
                <th scope="col">Indoors</th>
                <th scope="col">Work / rest</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.hour} className={row.inShift ? 'in-shift' : undefined}>
                  <th scope="row">
                    {formatHour(row.hour)}
                    {row.inShift && <span className="shift-tag">shift</span>}
                  </th>
                  <td>{formatDeg(row.temp, units)}</td>
                  <td>{Math.round(row.rh)} %</td>
                  <td>{formatDeg(row.feels, units)}</td>
                  <td>{formatDeg(row.sun, units)}</td>
                  <td>{formatDeg(row.shade, units)}</td>
                  <td>{formatDeg(row.indoor, units)}</td>
                  <td>
                    {row.inShift ? (row.stopped ? 'stop' : `${row.workMin} / ${row.restMin}`) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="table-note">
          All values are WBGT except Air and Feels like. Sun uses solar radiation and wind; shade and indoors use
          0.7 · wet bulb + 0.3 · air. Estimates, not site measurements.
        </p>
      </section>

      <NextLinks
        links={[
          { to: '/plan', label: 'The plan', hint: 'Back to the shift' },
          { to: '/job', label: 'The job', hint: 'Change the place or the hours' },
        ]}
      />
    </div>
  );
}
