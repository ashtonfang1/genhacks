import { Printer } from 'lucide-react';
import BreakList from '../components/BreakList';
import HeatCard from '../components/HeatCard';
import NextLinks from '../components/NextLinks';
import NowStrip from '../components/NowStrip';
import PlanTable from '../components/PlanTable';
import ShareCard from '../components/ShareCard';
import ShiftCard from '../components/ShiftCard';
import ShiftTimeline from '../components/ShiftTimeline';
import { WORKLOAD_LABEL } from '../lib/acgih';
import { formatDate, formatDelta, formatHour, formatMinutes, formatTemp } from '../lib/format';
import { EXPOSURE_LABEL } from '../lib/options';
import { Link } from '../lib/router';
import { usePlanner } from '../lib/store';
import type { Plan } from '../lib/types';

function bigClock(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours && mins) return `${hours}h ${String(mins).padStart(2, '0')}`;
  if (hours) return `${hours}h`;
  return `${mins}m`;
}

interface HeadlineCopy {
  deck: string;
  clock: string;
  unit: string;
  label: string;
}

function headlineFor(plan: Plan): HeadlineCopy {
  if (plan.totalWorkMin === 0) {
    return {
      deck: 'The plan has',
      clock: '0h',
      unit: 'of safe work',
      label: 'The plan has no safe work window.',
    };
  }
  if (plan.verdict === 'clear') {
    return {
      deck: 'The plan keeps the',
      clock: 'full shift',
      unit: 'on the clock',
      label: 'The plan keeps the full shift on the clock.',
    };
  }
  return {
    deck: 'The plan keeps',
    clock: bigClock(plan.totalWorkMin),
    unit: 'on the clock',
    label: `The plan keeps ${formatMinutes(plan.totalWorkMin)} on the clock.`,
  };
}

function Headline({ copy }: { copy: HeadlineCopy }) {
  return (
    <>
      <span className="hero-deck">{copy.deck}</span>
      <span className="hero-clock">{copy.clock}</span>
      <span className="hero-unit">{copy.unit}</span>
    </>
  );
}

export default function PlanPage() {
  const {
    day,
    options,
    plan,
    best,
    limits,
    selected,
    setSelected,
    patchOptions,
    openAsk,
    units,
    locate,
    locating,
  } = usePlanner();
  const limit = limits.continuous;
  const peak = plan.peak;
  const peakTemp = day.hours.length ? Math.max(...day.hours.map((hour) => hour.temp)) : 0;
  const headline = headlineFor(plan);

  const lead =
    plan.verdict === 'clear'
      ? `The heat stays under your ${formatTemp(limit, units)} limit all shift.`
      : plan.totalWorkMin === 0
        ? `The heat is over your ${formatTemp(limit, units)} limit, even in shade.`
        : `${WORKLOAD_LABEL[options.workload]} work · ${formatMinutes(plan.shiftMin)} · ${EXPOSURE_LABEL[options.exposure].toLowerCase()} · ${formatTemp(limit, units)} limit.`;

  return (
    <div className="plan-screen">
        {day.source === 'sample' && (
          <aside className="sample-strip" aria-label="Sample day">
            <span>
              <strong>Sample day.</strong> {formatDate(day.date)}. Not today.
            </span>
            <button type="button" className="link-btn" onClick={locate} disabled={locating}>
              {locating ? 'Locating…' : 'Use my location'}
            </button>
            <Link to="/job">Search a place</Link>
          </aside>
        )}
        <NowStrip />

        <section className="hero">
          <div className="hero-copy">
            <p className="section-tag">01 / Shift docket</p>
            <p className="eyebrow">
              {day.place.name}
              {day.place.region ? `, ${day.place.region}` : ''} · {formatDate(day.date)} ·{' '}
              <span className="nowrap">{formatTemp(peakTemp, units, 0)} peak air</span>
            </p>
            <h1 className="hero-title" aria-label={headline.label}>
              <Headline copy={headline} />
            </h1>
            <p className="lead">{lead}</p>
            <p className="hero-meta">
              <span className={`dot${peak.wbgt >= limit ? ' dot-hot' : ''}`} aria-hidden="true" />
              <span>
                Peak {formatTemp(peak.wbgt, units)} WBGT at {formatHour(peak.hour)} ·{' '}
                {formatDelta(Math.abs(peak.wbgt - limit), units)} {peak.wbgt >= limit ? 'over' : 'under'} your limit
              </span>
            </p>
            <p className="hero-links">
              <Link to="/job">Change the job</Link>
              <span className="meta-sep" aria-hidden="true">
                ·
              </span>
              <button type="button" className="link-btn" onClick={openAsk}>
                Ask Shade
              </button>
              <span className="meta-sep" aria-hidden="true">
                ·
              </span>
              <Link to="/method">How it is made</Link>
              <span className="meta-sep" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                className="link-btn link-btn-icon"
                onClick={() => window.print()}
              >
                <Printer size={12} aria-hidden="true" />
                Print the card
              </button>
            </p>
          </div>

          <ShiftCard plan={plan} options={options} limit={limit} units={units} />
        </section>

        <div className="stack">
          <HeatCard />

          <section className="card plan-card" aria-labelledby="plan-title">
            <div className="card-head">
              <h2 id="plan-title" className="kicker">
                The plan
              </h2>
              <span className="hint">
                {formatMinutes(plan.shiftMin)} shift · {WORKLOAD_LABEL[options.workload].toLowerCase()} work ·{' '}
                {options.crew === 1 ? '1 person' : `${options.crew} people`}
              </span>
            </div>

            {best && best.gainMin >= 20 && best.start !== options.start && (
              <div className="notice">
                <p>
                  <strong>
                    Start at {formatHour(best.start)} instead of {formatHour(options.start)}.
                  </strong>{' '}
                  Same shift length, {formatMinutes(best.gainMin)} more on the clock.
                </p>
                <button type="button" onClick={() => patchOptions({ start: best.start, end: best.end })}>
                  Move the start
                </button>
              </div>
            )}

            <ShiftTimeline plan={plan} start={options.start} end={options.end} />
            <BreakList />
          </section>

          <section className="card" aria-labelledby="hourly-title">
            <div className="card-head">
              <h2 id="hourly-title" className="kicker">
                Hour by hour
              </h2>
              <span className="hint">Work and rest inside each hour</span>
            </div>
            <PlanTable plan={plan} selected={selected} onSelect={setSelected} />
            <p className="table-note">
              Work is rounded down to 5 min. Rest is at the end of each hour, in shade.
              {plan.stopMin > 0 && ' Stop hours have no safe work, even in shade.'}
            </p>
          </section>

          <ShareCard />

          <NextLinks
            links={[
              { to: '/conditions', label: 'Conditions', hint: 'Every hour and every number' },
              { to: '/guide', label: 'The guide', hint: 'Water, rest and first aid' },
            ]}
          />
        </div>
    </div>
  );
}
