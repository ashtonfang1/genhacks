import { WORKLOAD_LABEL } from './acgih';
import { formatHour } from './format';
import type { Exposure, PlanOptions, Workload } from './types';

/** The job Shade starts with: an eight-hour summer shift in Toronto. */
export const DEFAULT_OPTIONS: PlanOptions = {
  start: 8,
  end: 16,
  workload: 'moderate',
  acclimatized: true,
  exposure: 'sun',
  crew: 1,
};

export const EXPOSURE_LABEL: Record<Exposure, string> = {
  sun: 'In sun',
  shade: 'In shade',
  indoor: 'Indoors',
};

export interface JobPreset {
  id: string;
  label: string;
  workload: Workload;
  exposure: Exposure;
  note: string;
}

/** Common jobs, so most people need one tap, not four settings. */
export const JOB_PRESETS: JobPreset[] = [
  {
    id: 'construction',
    label: 'Construction',
    workload: 'heavy',
    exposure: 'sun',
    note: 'Heavy work in direct sun: roofing, concrete, steel.',
  },
  {
    id: 'landscaping',
    label: 'Landscaping',
    workload: 'moderate',
    exposure: 'sun',
    note: 'Steady work in sun: mowing, planting, groundworks.',
  },
  {
    id: 'warehouse',
    label: 'Warehouse',
    workload: 'moderate',
    exposure: 'indoor',
    note: 'Indoor work with no direct sun. Radiant heat is not counted.',
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    workload: 'moderate',
    exposure: 'indoor',
    note: 'Hot indoor work. Ovens and grills add heat this model cannot see.',
  },
  {
    id: 'training',
    label: 'Training',
    workload: 'heavy',
    exposure: 'sun',
    note: 'Sport or drills in sun, with hard efforts.',
  },
];

const WORKLOADS: readonly Workload[] = ['light', 'moderate', 'heavy'];
const EXPOSURES: readonly Exposure[] = ['sun', 'shade', 'indoor'];

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Times are decimal hours in 30-minute steps. */
function halfHour(value: number): number {
  return Math.round(value * 2) / 2;
}

/** Make any stored or typed value safe to run through the engine. */
export function sanitizeOptions(input: unknown): PlanOptions {
  if (!input || typeof input !== 'object') return { ...DEFAULT_OPTIONS };
  const raw = input as Partial<Record<keyof PlanOptions, unknown>>;

  const rawStart = typeof raw.start === 'number' && Number.isFinite(raw.start) ? raw.start : DEFAULT_OPTIONS.start;
  const rawEnd = typeof raw.end === 'number' && Number.isFinite(raw.end) ? raw.end : DEFAULT_OPTIONS.end;
  const start = clampNumber(halfHour(rawStart), 0, 23);
  const end = clampNumber(halfHour(rawEnd), start + 0.5, 24);
  const workload = WORKLOADS.includes(raw.workload as Workload)
    ? (raw.workload as Workload)
    : DEFAULT_OPTIONS.workload;
  const exposure = EXPOSURES.includes(raw.exposure as Exposure)
    ? (raw.exposure as Exposure)
    : DEFAULT_OPTIONS.exposure;
  const acclimatized =
    typeof raw.acclimatized === 'boolean' ? raw.acclimatized : DEFAULT_OPTIONS.acclimatized;
  const crew =
    typeof raw.crew === 'number' && Number.isFinite(raw.crew)
      ? Math.round(clampNumber(raw.crew, 1, 40))
      : DEFAULT_OPTIONS.crew;

  return { start, end, workload, exposure, acclimatized, crew };
}

/** One short sentence for the "plan updated" notice. */
export function describePatch(patch: Partial<PlanOptions>): string {
  if (patch.start !== undefined && patch.end !== undefined) {
    return `Shift moved to ${formatHour(patch.start)}–${formatHour(patch.end)}.`;
  }
  if (patch.workload !== undefined) {
    return `Work type: ${WORKLOAD_LABEL[patch.workload].toLowerCase()}.`;
  }
  if (patch.exposure !== undefined) {
    return `Work setting: ${EXPOSURE_LABEL[patch.exposure].toLowerCase()}.`;
  }
  if (patch.acclimatized !== undefined) {
    return patch.acclimatized ? 'Marked as acclimatised.' : 'Marked as not acclimatised.';
  }
  if (patch.crew !== undefined) {
    return patch.crew === 1 ? 'One person on the shift.' : `Crew size: ${patch.crew} people.`;
  }
  return 'The plan changed.';
}
