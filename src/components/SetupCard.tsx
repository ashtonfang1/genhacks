import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { WORKLOAD_EXAMPLES, WORKLOAD_LABEL } from '../lib/acgih';
import { formatHour } from '../lib/format';
import { EXPOSURE_LABEL, JOB_PRESETS } from '../lib/options';
import { SAMPLES } from '../lib/samples';
import { usePlanner } from '../lib/store';
import { searchPlaces } from '../lib/weather';
import type { GeoResult } from '../lib/weather';
import type { Exposure, Workload } from '../lib/types';

const WORKLOADS: Workload[] = ['light', 'moderate', 'heavy'];
const EXPOSURES: Exposure[] = ['sun', 'shade', 'indoor'];

export default function SetupCard() {
  const {
    options,
    patchOptions,
    applyPatch,
    day,
    sampleIndex,
    changeScenario,
    goLive,
    busy,
    locate,
    locating,
  } = usePlanner();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Search as people type, but only after a pause. One request per name, not per key.
  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchPlaces(text);
        if (cancelled) return;
        setResults(found);
        setSearchError(found.length === 0 ? 'No place found. Try a city or town name.' : null);
      } catch {
        if (!cancelled) setSearchError('Place search is unavailable. Use a sample day instead.');
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  async function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (text.length < 2) return;
    setSearching(true);
    setSearchError(null);
    try {
      const found = await searchPlaces(text);
      setResults(found);
      if (found.length === 0) setSearchError('No place found. Try a city or town name.');
    } catch {
      setSearchError('Place search is unavailable. Use a sample day instead.');
    } finally {
      setSearching(false);
    }
  }

  function choose(result: GeoResult) {
    goLive(result);
    setResults([]);
    setQuery('');
  }

  const hours = Array.from({ length: 48 }, (_, i) => i / 2);
  const place = day.place;

  return (
    <section className="card" aria-labelledby="setup-title">
      <div className="card-head">
        <h2 id="setup-title" className="kicker">
          The job
        </h2>
        <span className="hint">Changes apply at once</span>
      </div>

      <div className="field">
        <span className="label">Where</span>
        <form className="search" onSubmit={submitSearch}>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setResults([]);
            }}
            placeholder="Search a city or town"
            aria-label="Search a city or town"
            aria-controls="place-results"
            autoComplete="off"
          />
          <button type="submit" className="icon-btn" disabled={searching} aria-label="Search">
            {searching ? '…' : '→'}
          </button>
        </form>
        <p id="place-search-status" className="sr-only" role="status">
          {searching ? 'Searching for places.' : results.length > 0 ? `${results.length} places found.` : ''}
        </p>
        {searchError && <p className="field-error">{searchError}</p>}
        {results.length > 0 && (
          <ul className="search-results" id="place-results">
            {results.map((result) => (
              <li key={`${result.lat},${result.lon}`}>
                <button type="button" onClick={() => choose(result)}>
                  <strong>{result.name}</strong>
                  <span>{[result.region, result.country].filter(Boolean).join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="place-row">
          <span className="place-name">
            {place.name}
            {place.region ? `, ${place.region}` : ''}
          </span>
          <button type="button" className="link-btn" onClick={locate} disabled={locating || busy}>
            {locating ? 'Locating…' : 'Use my location'}
          </button>
        </div>
      </div>

      <div className="field">
        <span className="label">Day</span>
        <div className="seg" aria-busy={busy}>
          <button
            type="button"
            aria-pressed={day.source === 'live'}
            onClick={() => changeScenario('live', 0)}
            disabled={busy}
          >
            {busy ? 'Loading…' : 'Live'}
          </button>
          {SAMPLES.map((sample, index) => (
            <button
              key={sample.label}
              type="button"
              aria-pressed={day.source === 'sample' && sampleIndex === index}
              onClick={() => changeScenario('sample', index)}
            >
              {sample.place.name}
            </button>
          ))}
        </div>
        <span className="hint">
          {busy ? `Fetching ${place.name}…` : day.source === 'live' ? `Today in ${place.name}.` : 'Archive day, offline.'}
        </span>
      </div>

      <div className="field">
        <span className="label">Start from a job</span>
        <div className="preset-row">
          {JOB_PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="preset-btn"
              onClick={() =>
                applyPatch(
                  { workload: item.workload, exposure: item.exposure },
                  `Preset: ${item.label.toLowerCase()}. ${item.note}`,
                )
              }
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="hint">Sets two fields.</span>
      </div>

      <div className="field">
        <span className="label">Type of work</span>
        <div className="seg">
          {WORKLOADS.map((workload) => (
            <button
              key={workload}
              type="button"
              aria-pressed={options.workload === workload}
              onClick={() => patchOptions({ workload })}
            >
              {WORKLOAD_LABEL[workload]}
            </button>
          ))}
        </div>
        <span className="hint">{WORKLOAD_EXAMPLES[options.workload]}</span>
      </div>

      <div className="field">
        <span className="label">The sun</span>
        <div className="seg">
          {EXPOSURES.map((exposure) => (
            <button
              key={exposure}
              type="button"
              aria-pressed={options.exposure === exposure}
              onClick={() => patchOptions({ exposure })}
            >
              {EXPOSURE_LABEL[exposure]}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="label">Shift</span>
        <div className="shift-row">
          <label>
            <span>Start</span>
            <select
              value={options.start}
              onChange={(event) => {
                const start = Number(event.target.value);
                patchOptions({ start, end: Math.max(start + 0.5, options.end) });
              }}
            >
              {hours.slice(0, 46).map((hour) => (
                <option key={hour} value={hour}>
                  {formatHour(hour)}
                </option>
              ))}
            </select>
          </label>
          <span className="dash">→</span>
          <label>
            <span>End</span>
            <select
              value={options.end}
              onChange={(event) => {
                const end = Number(event.target.value);
                patchOptions({ end, start: Math.min(options.start, end - 0.5) });
              }}
            >
              {hours.slice(1).map((hour) => (
                <option key={hour} value={hour}>
                  {formatHour(hour)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="field">
        <span className="label">Crew</span>
        <div className="crew-row">
          <button
            type="button"
            onClick={() => patchOptions({ crew: options.crew - 1 })}
            aria-label="One person fewer"
            disabled={options.crew <= 1}
          >
            <Minus size={14} aria-hidden="true" />
          </button>
          <input
            type="number"
            min={1}
            max={40}
            value={options.crew}
            aria-label="People on the shift"
            onChange={(event) => {
              const crew = Number(event.target.value);
              if (Number.isFinite(crew)) patchOptions({ crew });
            }}
          />
          <button
            type="button"
            onClick={() => patchOptions({ crew: options.crew + 1 })}
            aria-label="One person more"
            disabled={options.crew >= 40}
          >
            <Plus size={14} aria-hidden="true" />
          </button>
          <span className="crew-unit">{options.crew === 1 ? 'person' : 'people'}</span>
        </div>
        <span className="hint">Sizes water and jugs.</span>
      </div>

      <label className="toggle">
        <input
          type="checkbox"
          checked={options.acclimatized}
          onChange={(event) => patchOptions({ acclimatized: event.target.checked })}
        />
        <span className="toggle-track" aria-hidden="true" />
        <span>
          <strong>Acclimatised</strong>
          <em>Two weeks or more of regular work in heat</em>
        </span>
      </label>
    </section>
  );
}
