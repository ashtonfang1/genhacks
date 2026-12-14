import { usePlanner } from '../lib/store';

/** °C / °F for every number in the app. Persisted with the job. */
export default function UnitsToggle() {
  const { units, setUnits } = usePlanner();

  return (
    <div className="units" role="group" aria-label="Temperature units">
      <button type="button" aria-pressed={units === 'c'} onClick={() => setUnits('c')}>
        °C
      </button>
      <button type="button" aria-pressed={units === 'f'} onClick={() => setUnits('f')}>
        °F
      </button>
    </div>
  );
}
