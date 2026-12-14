import { Clock, Hammer, Sun, Thermometer, Users } from 'lucide-react';
import NextLinks from '../components/NextLinks';
import SetupCard from '../components/SetupCard';
import { formatMinutes, formatTemp } from '../lib/format';
import { Link } from '../lib/router';
import { usePlanner } from '../lib/store';

export default function JobPage() {
  const { day, options, plan, limits, resetJob, units } = usePlanner();

  return (
    <div className="stack">
      <section className="page-head">
        <p className="eyebrow">03 / Work order</p>
        <h1>Set the job.</h1>
        <p className="lead">These settings drive every page. They stay in this browser.</p>
      </section>

      <div className="job-layout">
        <SetupCard />

        <aside className="job-side">
          <section className="card" aria-labelledby="summary-title">
            <div className="card-head">
              <h2 id="summary-title" className="kicker">
                Live summary
              </h2>
              <span className="hint">Updates at once</span>
            </div>
            <p className="summary-value">{formatMinutes(plan.totalWorkMin)}</p>
            <p className="summary-label">on the clock</p>
            <div className="summary-rows">
              <div className="summary-row">
                <span>In shade</span>
                <strong>{formatMinutes(plan.shadeRestMin)}</strong>
              </div>
              {plan.stopMin > 0 && (
                <div className="summary-row">
                  <span>Stopped</span>
                  <strong>{formatMinutes(plan.stopMin)}</strong>
                </div>
              )}
              <div className="summary-row">
                <span>Breaks</span>
                <strong>{plan.breakCount}</strong>
              </div>
              <div className="summary-row">
                <span>Water each</span>
                <strong>{plan.waterL.toFixed(1)} L</strong>
              </div>
              <div className="summary-row">
                <span>Water for {options.crew === 1 ? '1 person' : `${options.crew} people`}</span>
                <strong>{plan.crewWaterL.toFixed(1)} L</strong>
              </div>
              <div className="summary-row">
                <span>Your limit</span>
                <strong>{formatTemp(limits.continuous, units)}</strong>
              </div>
              <div className="summary-row">
                <span>Peak heat</span>
                <strong>{formatTemp(plan.peak.wbgt, units)}</strong>
              </div>
              <div className="summary-row">
                <span>Day</span>
                <strong>{day.place.name}</strong>
              </div>
            </div>
            <div className="summary-actions">
              <Link className="btn-primary" to="/plan">
                Open the plan
              </Link>
              <button type="button" className="btn-ghost" onClick={resetJob}>
                Reset
              </button>
            </div>
            <p className="card-note">Saved here. No account.</p>
          </section>

          <section className="card" aria-labelledby="uses-title">
            <div className="card-head">
              <h2 id="uses-title" className="kicker">
                At a glance
              </h2>
            </div>
            <ul className="icon-list">
              <li>
                <Hammer size={16} aria-hidden="true" />
                <span>
                  <strong>Work type</strong> sets the limit.
                </span>
              </li>
              <li>
                <Sun size={16} aria-hidden="true" />
                <span>
                  <strong>Sun or shade</strong> sets the heat load.
                </span>
              </li>
              <li>
                <Clock size={16} aria-hidden="true" />
                <span>
                  <strong>Shift</strong> sets the plan hours.
                </span>
              </li>
              <li>
                <Users size={16} aria-hidden="true" />
                <span>
                  <strong>Crew</strong> sets water and jugs.
                </span>
              </li>
              <li>
                <Thermometer size={16} aria-hidden="true" />
                <span>
                  <strong>°C or °F</strong> is display only.
                </span>
              </li>
            </ul>
            <p className="card-note">
              <Link to="/method">The maths →</Link>
            </p>
          </section>
        </aside>
      </div>

      <NextLinks
        links={[
          { to: '/plan', label: 'The plan', hint: 'See the shift as a timetable' },
          { to: '/guide', label: 'The guide', hint: 'Water, rest and first aid' },
        ]}
      />
    </div>
  );
}
