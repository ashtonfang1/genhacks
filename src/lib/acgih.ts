import type { Workload } from './types';

/**
 * ACGIH heat-stress screening criteria, WBGT in °C.
 *
 * Source: ACGIH TLVs and BEIs, as reproduced by CCOHS ("Hot Environments —
 * Assessment and Control Measures", Table 1) and OSHA's Technical Manual.
 * Columns are the allowed work share of each work/rest cycle:
 *   75–100 % work, 50–75 %, 25–50 %, 0–25 %.
 * "null" means the criteria give no value, i.e. that work share is not
 * acceptable at any WBGT (heavy continuous work, for example).
 *
 * The 75–100 % column is the continuous-work TLV. That value is what Shade
 * compares a time-weighted average against.
 */
type Row = [number | null, number | null, number | null, number | null];

const TABLE: Record<'acclimatized' | 'unacclimatized', Record<Workload, Row>> = {
  acclimatized: {
    light: [31.0, 31.0, 32.0, 32.5],
    moderate: [28.0, 29.0, 30.0, 31.5],
    heavy: [null, 27.5, 29.0, 30.5],
  },
  unacclimatized: {
    light: [28.0, 28.5, 29.5, 30.0],
    moderate: [25.0, 26.0, 27.0, 29.0],
    heavy: [null, 24.0, 25.5, 28.0],
  },
};

export interface WbgtLimits {
  /** Continuous-work WBGT limit, used for the time-weighted average. */
  continuous: number;
  /** Highest work share the criteria allow, even in cool conditions. */
  maxWorkFraction: number;
  /** All four column values, for the method panel. */
  row: Row;
}

export function wbgtLimits(workload: Workload, acclimatized: boolean): WbgtLimits {
  const row = TABLE[acclimatized ? 'acclimatized' : 'unacclimatized'][workload];
  const continuous = row[0] ?? row[1] ?? row[2] ?? 24;
  return {
    continuous,
    maxWorkFraction: row[0] === null ? 0.75 : 1,
    row,
  };
}

/**
 * Allowed work share when rest happens somewhere cooler than the work.
 *
 * Time-weighted average method (ACGIH): if the work is at WBGT_w and rest at
 * WBGT_r, the share f of time on the clock is acceptable while
 *     f·WBGT_w + (1 − f)·WBGT_r ≤ continuous limit.
 * Resting in shade instead of in the sun is therefore worth real minutes.
 * This is the method ACGIH prescribes when the work and rest areas differ. The
 * four-column table in the Method panel is the same-environment shortcut; it
 * cannot be mixed with this calculation.
 */
export function workFractionWithShade(
  wbgtWork: number,
  wbgtRest: number,
  workload: Workload,
  acclimatized: boolean,
): number {
  const { continuous, maxWorkFraction } = wbgtLimits(workload, acclimatized);
  // Even resting in the cooler spot is over the limit: no amount of work is safe.
  if (wbgtRest >= continuous) return 0;
  if (wbgtWork <= continuous) return maxWorkFraction;

  const gap = wbgtWork - wbgtRest;
  if (gap < 0.05) return 0;
  const f = (continuous - wbgtRest) / gap;
  return Math.max(0, Math.min(maxWorkFraction, f));
}

export const WORKLOAD_LABEL: Record<Workload, string> = {
  light: 'Light',
  moderate: 'Moderate',
  heavy: 'Heavy',
};

export const WORKLOAD_EXAMPLES: Record<Workload, string> = {
  light: 'Standing, light hand work, slow walking',
  moderate: 'Brisk walking, lifting, pushing a cart',
  heavy: 'Shovelling, hauling, fast climbing',
};

/** Approximate metabolic rate, W. ACGIH class boundaries. */
export const WORKLOAD_WATTS: Record<Workload, string> = {
  light: '117–233 W',
  moderate: '234–407 W',
  heavy: '408–580 W',
};
