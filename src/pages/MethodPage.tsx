import NextLinks from '../components/NextLinks';
import { WORKLOAD_LABEL, WORKLOAD_WATTS, wbgtLimits } from '../lib/acgih';
import { formatDeg, formatTemp, unitSymbol } from '../lib/format';
import { usePlanner } from '../lib/store';
import type { Workload } from '../lib/types';

const COLUMNS = ['75–100 % work', '50–75 %', '25–50 %', '0–25 %'];
const WORKLOADS: Workload[] = ['light', 'moderate', 'heavy'];

const FAQ = [
  {
    q: 'Why is my site hotter than the forecast?',
    a: 'The forecast is a grid value for a few square kilometres. A roof, fresh asphalt or a concrete yard can be much hotter than the air above the nearest weather cell. Sun and lack of wind raise WBGT further. If the decision is close, measure WBGT where the work happens.',
  },
  {
    q: 'Is this an OSHA or WorkSafe compliance record?',
    a: 'No. Shade is a screening tool built on the ACGIH limits. It does not replace a heat programme, training, medical checks, or a site measurement. US states, Canada and other countries set their own rules. Check the rule that applies to your site.',
  },
  {
    q: 'Why does shade buy back time?',
    a: 'The plan uses a time-weighted average. If the work is at one WBGT and the break is in a cooler place, the average can stay under your limit even when the work alone is over it. Rest in the sun has no such benefit.',
  },
  {
    q: 'Can I use it indoors?',
    a: 'Yes, as a first estimate. Indoors has no solar load, so the estimate uses the shade formula. Ovens, furnaces, dryers and hot surfaces add radiant heat that a weather forecast cannot see. Use a heat-stress meter near those sources.',
  },
  {
    q: 'Why 5-minute steps and clock hours?',
    a: 'A plan that says “work 37 minutes” does not survive a whiteboard. Shade rounds work down to 5 minutes and puts the break at the end of each hour, so the times are easy to remember. The rounding always goes down, never up.',
  },
  {
    q: 'What if the forecast changes during the day?',
    a: 'Recheck at midday, and again when the heat peaks. A live day can be refreshed on the Job page. If the site feels hotter than the plan says, trust the site and take a break.',
  },
  {
    q: 'Why not just the heat index?',
    a: 'The heat index uses air temperature and humidity only. It ignores sun, wind, clothing and how hard the person is working. WBGT is the standard measure for work in heat, and it is what the ACGIH limits are written in.',
  },
];

const GLOSSARY = [
  { term: 'WBGT', body: 'Wet-bulb globe temperature. One number for heat load, built from air temperature, humidity, sun and wind.' },
  { term: 'TWA', body: 'Time-weighted average. The average heat load over a work and rest cycle, weighted by the minutes in each place.' },
  { term: 'Acclimatisation', body: 'The body adapting to heat over 7–14 days. Acclimatised workers have higher limits.' },
  { term: 'Metabolic rate', body: 'The energy the body uses for the work. Light, moderate and heavy work sit in published bands.' },
  { term: 'Screening criteria', body: 'A table of limits used to decide whether more detailed assessment is needed. Not a medical limit for one person.' },
];

export default function MethodPage() {
  const { options, limits, units } = usePlanner();
  const limit = limits.continuous;
  const row = limits.row;

  return (
    <div className="stack">
      <section className="page-head">
        <p className="eyebrow">05 / Method note</p>
        <h1>Show the working.</h1>
        <p className="lead">Every step, for your current job.</p>
      </section>

      <section className="card" aria-labelledby="limits-title">
        <div className="card-head">
          <h2 id="limits-title" className="kicker">
            Limits at a glance
          </h2>
          <span className="hint">Continuous work, {unitSymbol(units)} WBGT</span>
        </div>
        <p className="table-swipe">Swipe the table for every column →</p>
        <div className="table-scroll">
          <table className="data-table is-compact" aria-label="ACGIH continuous-work limits">
            <thead>
              <tr>
                <th scope="col">Work type</th>
                <th scope="col">Metabolic rate</th>
                <th scope="col">Acclimatised</th>
                <th scope="col">Not acclimatised</th>
              </tr>
            </thead>
            <tbody>
              {WORKLOADS.map((workload) => {
                const used = wbgtLimits(workload, true).row[0];
                const fresh = wbgtLimits(workload, false).row[0];
                return (
                  <tr key={workload} className={workload === options.workload ? 'is-current' : undefined}>
                    <th scope="row">
                      {WORKLOAD_LABEL[workload]}
                      {workload === options.workload && <span className="shift-tag">yours</span>}
                    </th>
                    <td>{WORKLOAD_WATTS[workload]}</td>
                    <td>{used === null ? '—' : formatDeg(used, units)}</td>
                    <td>{fresh === null ? '—' : formatDeg(fresh, units)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="table-note">
          ACGIH screening values. °F is a conversion. Your job is {WORKLOAD_LABEL[options.workload].toLowerCase()},{' '}
          {options.acclimatized ? 'acclimatised' : 'not acclimatised'}.
        </p>
      </section>

      <section aria-labelledby="steps-title">
        <div className="section-head">
          <h2 id="steps-title">How your number is made</h2>
          <span className="hint">Three steps</span>
        </div>
        <ol className="steps">
          <li>
            <span className="step-no">01</span>
            <h3>Heat load</h3>
            <p>
              In sun, WBGT comes from temperature, humidity, sun and wind. Shade and indoors use 0.7·T<sub>wet</sub>{' '}
              + 0.3·T<sub>air</sub>.
            </p>
            <code>WBGT = f(T, RH, solar, wind)</code>
          </li>
          <li>
            <span className="step-no">02</span>
            <h3>Your limit</h3>
            <p>
              The ACGIH limit for this job is <strong>{formatTemp(limit, units)}</strong> ({WORKLOAD_WATTS[options.workload]},{' '}
              {options.acclimatized ? 'acclimatised' : 'not acclimatised'}).
            </p>
            <p className="mini-caption">Screening table, rest in the same air</p>
            <div className="mini-table" role="presentation">
              {row.map((value, index) => (
                <div key={COLUMNS[index]}>
                  <span>{COLUMNS[index]}</span>
                  <strong>{value === null ? '—' : formatDeg(value, units)}</strong>
                </div>
              ))}
            </div>
          </li>
          <li>
            <span className="step-no">03</span>
            <h3>The split</h3>
            <p>
              Rest in shade is cooler. Solve the work share <em>f</em> so the hour stays under the limit. Round down
              to 5 min.
            </p>
            <code>f·WBGT(work) + (1−f)·WBGT(shade) ≤ limit</code>
          </li>
        </ol>
      </section>

      <section className="card" aria-labelledby="faq-title">
        <div className="card-head">
          <h2 id="faq-title" className="kicker">
            Questions people ask
          </h2>
          <span className="hint">Seven answers</span>
        </div>
        <div className="faq">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="card" aria-labelledby="glossary-title">
        <div className="card-head">
          <h2 id="glossary-title" className="kicker">
            Words used here
          </h2>
        </div>
        <dl className="glossary">
          {GLOSSARY.map((item) => (
            <div key={item.term}>
              <dt>{item.term}</dt>
              <dd>{item.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="caveats">
        <p>
          <strong>What this is not.</strong> A screening tool, not a medical device. WBGT is estimated from weather
          data, so treat it as ±1 °C and measure on site when the decision is close.
        </p>
        <p>
          <strong>Sources.</strong>{' '}
          <a href="https://www.ccohs.ca/oshanswers/phys_agents/heat/heat_control.html" target="_blank" rel="noreferrer">
            CCOHS / ACGIH screening criteria
          </a>
          {' · '}
          <a href="https://www.cdc.gov/niosh/heat-stress/recommendations" target="_blank" rel="noreferrer">
            NIOSH heat recommendations
          </a>
          {' · '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo weather data
          </a>
          {' · '}ISO 7243 · Stull (2011), J. Appl. Meteor. Climatol. 50 · Ono &amp; Tonouchi (2014), J. Japan Soc.
          Hydrol. Water Resour. · ACGIH TLVs and BEIs.
        </p>
      </div>

      <NextLinks
        links={[
          { to: '/plan', label: 'The plan', hint: 'See the result of the method' },
          { to: '/guide', label: 'The guide', hint: 'Turn the number into a safe shift' },
        ]}
      />
    </div>
  );
}
