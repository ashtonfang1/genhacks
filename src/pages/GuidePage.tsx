import { Droplets, Footprints, HeartPulse, Phone, ShieldAlert, Thermometer, Umbrella } from 'lucide-react';
import CupRow from '../components/CupRow';
import NextLinks from '../components/NextLinks';
import { WORKLOAD_LABEL } from '../lib/acgih';
import { formatHour, formatMinutes, formatTemp } from '../lib/format';
import { longestBreak, waterAdvice } from '../lib/planner';
import { Link } from '../lib/router';
import { usePlanner } from '../lib/store';

export default function GuidePage() {
  const { plan, options, limits, units } = usePlanner();
  const limit = limits.continuous;
  const drink = waterAdvice(plan);
  const cups = Math.round((plan.waterL * 1000) / 250);
  const firstBreak = plan.breaks[0];
  const longest = longestBreak(plan);

  return (
    <div className="stack">
      <section className="page-head">
        <p className="eyebrow">04 / Safety brief</p>
        <h1>Work it safely.</h1>
        <p className="lead">
          For this job: {WORKLOAD_LABEL[options.workload].toLowerCase()} work, {formatMinutes(plan.shiftMin)},{' '}
          {options.crew === 1 ? 'one person' : `${options.crew} people`}.
        </p>
      </section>

      <div className="guide-grid">
        <article className="card guide-item">
          <div className="guide-icon" aria-hidden="true">
            <Droplets size={26} />
          </div>
          <h2 className="kicker">01 · Water</h2>
          <span className="guide-big">
            {(options.crew > 1 ? plan.crewWaterL : plan.waterL).toFixed(1)} L
          </span>
          <p className="guide-lead">{options.crew > 1 ? 'for the whole crew.' : 'for this shift.'}</p>
          <CupRow cups={cups} perPerson={options.crew > 1} />
          <p>
            {options.crew > 1 ? 'Each person: ' : ''}
            {drink.rule}.
          </p>
          {options.crew > 1 && (
            <p>
              Bring {plan.jugs18L} × 18 L {plan.jugs18L === 1 ? 'jug' : 'jugs'}.
            </p>
          )}
          <p className="guide-note">Water first. No alcohol.</p>
        </article>

        <article className="card guide-item">
          <div className="guide-icon" aria-hidden="true">
            <Umbrella size={26} />
          </div>
          <h2 className="kicker">02 · Rest</h2>
          <span className="guide-big">
            {formatMinutes(plan.verdict === 'stop' ? plan.stopMin : plan.shadeRestMin)}
          </span>
          <p className="guide-lead">{plan.verdict === 'stop' ? 'stopped.' : 'in shade.'}</p>
          <p>
            {firstBreak
              ? `${plan.breakCount} ${plan.breakCount === 1 ? 'break' : 'breaks'}. First at ${formatHour(
                  firstBreak.from,
                )}. Longest at ${formatHour(longest?.from ?? firstBreak.from)}.`
              : plan.verdict === 'stop'
                ? 'No safe work, even in shade.'
                : plan.stopMin > 0
                  ? 'No shade breaks.'
                  : 'No break needed.'}
          </p>
          {plan.stopMin > 0 && plan.verdict !== 'stop' && (
            <p className="guide-note">Stop {formatMinutes(plan.stopMin)}: even shade is over the limit.</p>
          )}
          <p className="guide-note">
            {plan.verdict === 'stop'
              ? 'Move the job to a cooler hour or indoors.'
              : 'Shade within two minutes. A break in the sun does not count.'}
          </p>
        </article>

        <article className="card guide-item">
          <div className="guide-icon" aria-hidden="true">
            <Thermometer size={26} />
          </div>
          <h2 className="kicker">03 · Acclimatisation</h2>
          <span className="guide-big">{formatTemp(limit, units)}</span>
          <p className="guide-lead">is your WBGT limit.</p>
          <p>
            {options.acclimatized ? 'Assumed in the plan.' : 'New to heat work. Lower limits apply.'}
          </p>
          <p className="guide-note">
            Full acclimatisation: 7–14 days. <Link to="/job">Change the job →</Link>
          </p>
        </article>
      </div>

      <section className="page-section" aria-labelledby="emergency-title">
        <div className="section-head">
          <h2 id="emergency-title">Know the two heat emergencies</h2>
          <span className="hint">911 in Canada and the US · your local number elsewhere</span>
        </div>
        <div className="emergency-grid">
          <article className="card emergency-card">
            <span className="kicker">Heat exhaustion</span>
            <h3>Stop, cool down, drink water.</h3>
            <ul>
              <li>Heavy sweating, cool or clammy skin</li>
              <li>Weakness, dizziness, headache or nausea</li>
              <li>Muscle cramps, or a fast, weak pulse</li>
            </ul>
            <p>
              <strong>Do:</strong> move to shade. Loosen clothing. Cool the skin and sip water. Get medical help if
              symptoms get worse.
            </p>
          </article>

          <article className="card emergency-card is-danger">
            <span className="kicker">Heat stroke · emergency</span>
            <h3>Call emergency services. Cool the person now.</h3>
            <ul>
              <li>Confusion, slurred speech, or a seizure</li>
              <li>Fainting, or a body temperature above 40 °C (104 °F)</li>
              <li>Very hot skin, with or without sweating</li>
            </ul>
            <p>
              <strong>Do:</strong> call emergency services. Move the person out of the heat and cool them now. Do
              not give drinks to someone confused or unconscious, and do not wait for the ambulance.
            </p>
          </article>
        </div>

        <div className="card first-ten">
          <div className="first-ten-head">
            <ShieldAlert size={18} aria-hidden="true" />
            <h3>The first ten minutes</h3>
          </div>
          <ol>
            <li>
              <Phone size={14} aria-hidden="true" />
              <strong>Call.</strong> Say “heat stroke” and give the site address.
            </li>
            <li>
              <Footprints size={14} aria-hidden="true" />
              <strong>Move.</strong> Get the person out of the sun and into shade or a cool room.
            </li>
            <li>
              <Droplets size={14} aria-hidden="true" />
              <strong>Cool.</strong> Pour cool water over the skin and fan the body. Pack ice at the neck, armpits
              and groin. Cold water immersion is best if it is safe.
            </li>
            <li>
              <HeartPulse size={14} aria-hidden="true" />
              <strong>Stay.</strong> Do not leave the person alone. Keep cooling until help arrives.
            </li>
          </ol>
        </div>
        <p className="source-line">
          Signs and first aid from CDC and NIOSH heat-illness guidance. This page is not medical advice.
        </p>
      </section>

      <div className="risk-grid">
        <section className="card" aria-labelledby="risk-title">
          <div className="card-head">
            <h2 id="risk-title" className="kicker">
              Who is at higher risk
            </h2>
            <span className="hint">Check these people twice a shift</span>
          </div>
          <ul className="plain-list">
            <li>New workers, and anyone back after a week or more away.</li>
            <li>People taking some medicines, including for blood pressure or allergies. Ask a pharmacist.</li>
            <li>People with heart, kidney or thyroid conditions, or diabetes.</li>
            <li>Pregnant workers, and older workers.</li>
            <li>Anyone in heavy clothing or PPE, such as coveralls or a respirator.</li>
            <li>Anyone who has had heat illness before. It happens more easily the next time.</li>
          </ul>
          <p className="card-note">This list is a prompt for a conversation, not a diagnosis.</p>
        </section>

        <section className="card" aria-labelledby="after-title">
          <div className="card-head">
            <h2 id="after-title" className="kicker">
              After the shift
            </h2>
          </div>
          <ul className="plain-list">
            <li>Symptoms can start after work. Ask the crew how they feel before they leave.</li>
            <li>Fatigue, headache or nausea the next day can be a “heat hangover”. Treat it as a warning.</li>
            <li>Report incidents and near misses, even if nobody needed medical help.</li>
            <li>Write down the day: place, times, peak heat, breaks taken and any symptoms.</li>
            <li>Refill water and ice, and check tomorrow’s forecast before the next shift.</li>
          </ul>
        </section>
      </div>

      <section className="card" aria-labelledby="before-title">
        <div className="card-head">
          <h2 id="before-title" className="kicker">
            Before the shift
          </h2>
          <span className="hint">Seven checks</span>
        </div>
        <ul className="checklist">
          <li>
            Drink water before you start. Bring {plan.waterL.toFixed(1)} L
            {options.crew > 1 ? ` each, ${plan.crewWaterL.toFixed(1)} L for ${options.crew}.` : ' for this shift.'}
          </li>
          <li>Put the shade or the cool room where the crew can reach it in under two minutes.</li>
          <li>Tell everyone the break times at the start of the shift, not when the heat hits.</li>
          <li>Check on new workers and anyone on medication twice a shift.</li>
          <li>Agree who calls emergency services, and have the site address ready.</li>
          <li>Use the buddy system: nobody works alone in the hottest hours.</li>
          <li>Measure WBGT on site when the decision is close. This plan is an estimate.</li>
        </ul>
      </section>

      <NextLinks
        links={[
          { to: '/plan', label: 'The plan', hint: 'The break times for this shift' },
          { to: '/method', label: 'Method', hint: 'Where the limits come from' },
        ]}
      />
    </div>
  );
}
