import { WORKLOAD_LABEL } from '../lib/acgih';
import { formatDate, formatHour, formatMinutes, formatTemp } from '../lib/format';
import { EXPOSURE_LABEL } from '../lib/options';
import { waterAdvice } from '../lib/planner';
import { usePlanner } from '../lib/store';

/** Printed instead of the screen content. One page, black on white. */
export default function PrintSheet() {
  const { day, options, plan, units } = usePlanner();
  const place = day.place.region ? `${day.place.name}, ${day.place.region}` : day.place.name;
  const drink = waterAdvice(plan);
  const timelineSummary = `${formatMinutes(plan.totalWorkMin)} of work, ${formatMinutes(plan.shadeRestMin)} in shade${plan.stopMin > 0 ? `, ${formatMinutes(plan.stopMin)} stopped` : ''}, ${plan.breakCount} ${plan.breakCount === 1 ? 'break' : 'breaks'}.`;

  return (
    <section
      className={`print-sheet${plan.hours.length > 9 ? ' is-dense' : ''}`}
      aria-label="Printable shift card"
    >
      <header className="print-head">
        <div>
          <p className="print-brand">Shade / shift docket</p>
          <h1>Heat plan</h1>
        </div>
        <div className="print-place">
          <strong>{place}</strong>
          <span>{formatDate(day.date)}</span>
        </div>
      </header>

      <p className="print-job">
        {formatHour(options.start)}–{formatHour(options.end)} · {WORKLOAD_LABEL[options.workload]} work ·{' '}
        {EXPOSURE_LABEL[options.exposure]} · {options.acclimatized ? 'Acclimatised' : 'Not acclimatised'} ·{' '}
        {options.crew === 1 ? '1 person' : `${options.crew} people`}
      </p>

      <div className="print-stats">
        <div>
          <strong>{formatMinutes(plan.totalWorkMin)}</strong>
          <span>on the clock</span>
        </div>
        <div>
          <strong>{formatMinutes(plan.shadeRestMin)}</strong>
          <span>in shade</span>
        </div>
        <div>
          <strong>{formatTemp(plan.peak.wbgt, units)}</strong>
          <span>peak WBGT at {formatHour(plan.peak.hour)}</span>
        </div>
        <div>
          <strong>{formatTemp(plan.peak.limit, units)}</strong>
          <span>your limit</span>
        </div>
        <div>
          <strong>{plan.waterL.toFixed(1)} L</strong>
          <span>water each</span>
        </div>
        {options.crew > 1 ? (
          <div>
            <strong>{plan.crewWaterL.toFixed(1)} L</strong>
            <span>water for the crew</span>
          </div>
        ) : (
          <div>
            <strong>{plan.stopMin > 0 ? formatMinutes(plan.stopMin) : plan.breakCount}</strong>
            <span>
              {plan.stopMin > 0 ? 'stopped' : plan.breakCount === 1 ? 'break in shade' : 'breaks in shade'}
            </span>
          </div>
        )}
      </div>

      <p className="print-line">
        <strong>Water rule:</strong> {drink.rule}.{' '}
        {plan.verdict === 'stop'
          ? 'No work is planned.'
          : plan.breaks.length > 0
            ? 'Drink one cup at each break and sip the rest as you work.'
            : 'Sip water as you work.'}{' '}
        {options.crew > 1 &&
          `Bring about ${plan.jugs18L} × 18 L ${plan.jugs18L === 1 ? 'jug' : 'jugs'}.`}
      </p>

      <section className="print-timeline" aria-label={`Shift timeline: ${timelineSummary}`}>
        <div className="print-timeline-head">
          <h2>The shift</h2>
          <span>{timelineSummary}</span>
        </div>
        <div className="print-timeline-bar" aria-hidden="true">
          {plan.blocks.map((block, index) => (
            <span
              key={`${block.kind}-${block.from}-${index}`}
              className={`print-block is-${block.kind}`}
              style={{ width: `${(block.minutes / plan.shiftMin) * 100}%` }}
            />
          ))}
        </div>
        <div className="print-timeline-scale" aria-hidden="true">
          {[0, 0.25, 0.5, 0.75, 1].map((mark) => (
            <span key={mark}>{formatHour(options.start + (options.end - options.start) * mark)}</span>
          ))}
        </div>
        <p className="print-timeline-legend">
          Solid: work. Hatched: shade rest.{plan.stopMin > 0 ? ' Dark: stop work.' : ''} Longest stretch
          without a break: {formatMinutes(plan.longestWorkMin)}.
        </p>
      </section>

      <div className="print-columns">
        <section>
          <h2>Break times</h2>
          {plan.breaks.length > 0 ? (
            <table className="print-table">
              <thead>
                <tr>
                  <th>Start</th>
                  <th>End</th>
                  <th>Break</th>
                  <th>Drink</th>
                </tr>
              </thead>
              <tbody>
                {plan.breaks.map((block, index) => (
                  <tr key={`${block.from}-${index}`}>
                    <td>{formatHour(block.from)}</td>
                    <td>{formatHour(block.to)}</td>
                    <td>{block.minutes} min</td>
                    <td>{block.waterMl} ml</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="print-note">
              {plan.verdict === 'stop'
                ? 'No safe work. Even shade is over the limit.'
                : plan.stopMin > 0
                  ? 'No shade breaks. Stop work during the hours below.'
                  : 'No breaks needed. The heat stays under your limit.'}
            </p>
          )}
          {plan.stopMin > 0 && (
            <p className="print-note">
              <strong>Stop work:</strong>{' '}
              {plan.blocks
                .filter((block) => block.kind === 'stop')
                .map((block) => `${formatHour(block.from)}–${formatHour(block.to)}`)
                .join(', ')}
              . Even shade is over the limit.
            </p>
          )}
          {plan.verdict !== 'stop' && (
            <p className="print-note">
              Rest in shade, a cool room or air conditioning. Rest in the sun does not count.
            </p>
          )}
        </section>

        <section>
          <h2>Hour by hour</h2>
          <table className="print-table">
            <thead>
              <tr>
                <th>Hour</th>
                <th>Work</th>
                <th>Rest / stop</th>
                <th>WBGT</th>
              </tr>
            </thead>
            <tbody>
              {plan.hours.map((row) => (
                <tr key={row.hour}>
                  <td>{formatHour(row.from)}</td>
                  <td>{row.state === 'stop' ? 'stop' : `${row.workMin} min`}</td>
                  <td>{row.state === 'stop' ? '—' : `${row.restMin} min`}</td>
                  <td>{formatTemp(row.wbgt, units)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="print-safety">
        <h2>If someone goes down</h2>
        <p className="print-symptom">
          <strong>Heat stroke — call emergency services:</strong> confusion, slurred speech, a seizure, fainting, or
          a body temperature above 40 °C. Very hot skin, with or without sweating. Do not wait for the ambulance to
          start cooling.
        </p>
        <ol className="print-steps">
          <li>
            <strong>Call.</strong>
            <span>911 (or your local number) and say “heat stroke”. Give the site address.</span>
          </li>
          <li>
            <strong>Move.</strong>
            <span>Get the person out of the sun, into shade or a cool room.</span>
          </li>
          <li>
            <strong>Cool.</strong>
            <span>Pour cool water over the skin and fan. Ice at the neck, armpits and groin. Cold water immersion is
            best if it is safe.</span>
          </li>
          <li>
            <strong>Stay.</strong>
            <span>Do not leave the person alone. Keep cooling until help arrives. Do not give drinks to someone
            confused or unconscious.</span>
          </li>
        </ol>
        <p className="print-note">
          <strong>Heat exhaustion:</strong> heavy sweating, dizziness, headache, nausea or cramps. Stop work, move to
          a cool place, loosen clothing, cool the skin and sip water. Get help if it does not pass within an hour.
        </p>
      </section>

      <div className="print-risks">
        <section>
          <h2>Check twice this shift</h2>
          <ul>
            <li>New workers, and anyone back after a week or more away.</li>
            <li>People on some medicines, including for blood pressure or allergies.</li>
            <li>People with heart, kidney or thyroid conditions, or diabetes.</li>
            <li>Pregnant and older workers; anyone in heavy clothing or PPE.</li>
            <li>Anyone who has had heat illness before.</li>
          </ul>
        </section>
        <section>
          <h2>After the shift</h2>
          <ul>
            <li>Ask the crew how they feel before they leave.</li>
            <li>Fatigue, headache or nausea the next day is a warning.</li>
            <li>Report incidents and near misses, even if no one needed help.</li>
            <li>Refill water and check tomorrow's forecast.</li>
          </ul>
        </section>
      </div>

      <section className="print-checks">
        <h2>Before the shift</h2>
        <ul>
          <li>Brief the crew on the break times and the water plan.</li>
          <li>Put shade or the cool room within two minutes of the work.</li>
          <li>Check new workers and anyone on medication twice this shift.</li>
          <li>Measure WBGT on site if the decision is close. This card is an estimate.</li>
        </ul>
      </section>

      <footer className="print-foot">
        <span>
          Made by Shade on {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.
          Screening estimate from an hourly forecast, not a site measurement. ACGIH screening criteria. Not medical
          advice.
        </span>
      </footer>
    </section>
  );
}
