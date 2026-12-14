import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { wbgtLimits } from './acgih';
import type { WbgtLimits } from './acgih';
import { DEFAULT_OPTIONS, describePatch, sanitizeOptions } from './options';
import { bestWindow, planShift } from './planner';
import { DEFAULT_SAMPLE, SAMPLES } from './samples';
import { cleanHash, jobLink, sharedJobFromHash } from './share';
import type { Plan, PlanOptions, Place, Units, WeatherDay, WindowSuggestion } from './types';
import { fetchForecast } from './weather';

const STORAGE_KEY = 'shade.job.v1';
const UNITS_KEY = 'shade.units.v1';

interface Stored {
  options: PlanOptions;
  sampleIndex: number;
}

interface Initial extends Stored {
  /** A place from a shared link, to fetch again on open. */
  sharedPlace?: Place;
  hadShared: boolean;
}

interface PlannerValue {
  day: WeatherDay;
  sampleIndex: number;
  options: PlanOptions;
  units: Units;
  selected: number;
  plan: Plan;
  best: WindowSuggestion | null;
  limits: WbgtLimits;
  busy: boolean;
  locating: boolean;
  error: string | null;
  toast: string | null;
  askOpen: boolean;
  /** A link that reopens this job on another device. */
  shareUrl: string;
  setSelected: (hour: number) => void;
  setUnits: (units: Units) => void;
  patchOptions: (patch: Partial<PlanOptions>) => void;
  applyPatch: (patch: Partial<PlanOptions>, note?: string) => void;
  changeScenario: (kind: 'live' | 'sample', index: number) => void;
  goLive: (place: Place) => void;
  locate: () => void;
  resetJob: () => void;
  clearError: () => void;
  openAsk: () => void;
  closeAsk: () => void;
  announce: (message: string) => void;
}

const PlannerContext = createContext<PlannerValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown error.';
}

function readStored(): Stored {
  const fallback: Stored = { options: { ...DEFAULT_OPTIONS }, sampleIndex: 0 };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { options?: unknown; sampleIndex?: unknown };
    const index =
      typeof parsed.sampleIndex === 'number' && Number.isInteger(parsed.sampleIndex) ? parsed.sampleIndex : 0;
    return {
      options: sanitizeOptions(parsed.options),
      sampleIndex: index >= 0 && index < SAMPLES.length ? index : 0,
    };
  } catch {
    return fallback;
  }
}

function readUnits(): Units {
  try {
    return window.localStorage.getItem(UNITS_KEY) === 'f' ? 'f' : 'c';
  } catch {
    return 'c';
  }
}

function readInitial(): Initial {
  const stored = readStored();
  const shared = sharedJobFromHash(window.location.hash);
  if (!shared) return { ...stored, hadShared: false };
  return {
    options: shared.options,
    sampleIndex: shared.sampleIndex >= 0 && shared.sampleIndex < SAMPLES.length ? shared.sampleIndex : 0,
    sharedPlace: shared.place,
    hadShared: true,
  };
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [initial] = useState<Initial>(readInitial);
  const [options, setOptions] = useState<PlanOptions>(initial.options);
  const [sampleIndex, setSampleIndex] = useState(initial.sampleIndex);
  const [units, setUnitsState] = useState<Units>(readUnits);
  const [day, setDay] = useState<WeatherDay>(SAMPLES[initial.sampleIndex] ?? DEFAULT_SAMPLE);
  const [selected, setSelectedState] = useState(15);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  /** Guards against a slow live request overwriting a newer choice. */
  const requestRef = useRef(0);
  const sharedStarted = useRef(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const plan = useMemo(() => planShift(day, options), [day, options]);
  const best = useMemo(() => bestWindow(day, options), [day, options]);
  const limits = useMemo(
    () => wbgtLimits(options.workload, options.acclimatized),
    [options.workload, options.acclimatized],
  );
  const shareUrl = useMemo(
    () => jobLink(options, sampleIndex, day.source === 'live' ? day.place : undefined),
    [options, sampleIndex, day.source, day.place],
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const goLive = useCallback(
    async (place: Place) => {
      const ticket = requestRef.current + 1;
      requestRef.current = ticket;
      setBusy(true);
      setError(null);
      try {
        const live = await fetchForecast(place);
        if (requestRef.current !== ticket) return;
        setDay(live);
        notify(`Live forecast ready for ${live.place.name}.`);
      } catch (error) {
        if (requestRef.current !== ticket) return;
        const detail = errorMessage(error).replace(/[.!?]\s*$/, '');
        setError(`Live forecast unavailable: ${detail}. The sample day is still shown.`);
      } finally {
        if (requestRef.current === ticket) setBusy(false);
      }
    },
    [notify],
  );

  // Keep the job and the unit choice in this browser. The live forecast is
  // not cached, so a reload always starts on a bundled sample day.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ options, sampleIndex }));
    } catch {
      // Private mode or a full store: the app still works, it just forgets.
    }
  }, [options, sampleIndex]);

  useEffect(() => {
    try {
      window.localStorage.setItem(UNITS_KEY, units);
    } catch {
      // Display only. Nothing breaks.
    }
  }, [units]);

  // A shared link is a one-time message, not a permanent setting. Read it,
  // then drop the token so a later reload opens the job as it is now.
  useEffect(() => {
    if (!initial.hadShared) return;
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}${cleanHash(window.location.hash)}`,
    );
  }, [initial.hadShared]);

  useEffect(() => {
    if (!initial.sharedPlace || sharedStarted.current) return;
    sharedStarted.current = true;
    void goLive(initial.sharedPlace);
    notify('Opened the shared job. Fetching the live forecast.');
  }, [initial.sharedPlace, goLive, notify]);

  useEffect(() => {
    if (day.hours.length === 0) return;
    const hottest = day.hours.reduce((a, b) => (b.temp > a.temp ? b : a), day.hours[0]);
    setSelectedState(hottest.hour);
  }, [day]);

  // When the shift moves, keep the chart cursor inside the new window.
  useEffect(() => {
    setSelectedState((current) => {
      if (current >= options.start && current < options.end) return current;
      const inside = day.hours.filter(
        (hour) => hour.hour >= Math.floor(options.start) && hour.hour < Math.ceil(options.end),
      );
      if (inside.length === 0) return current;
      const hottest = inside.reduce((a, b) => (b.temp > a.temp ? b : a), inside[0]);
      return hottest.hour;
    });
  }, [day, options.start, options.end]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const changeScenario = useCallback(
    (kind: 'live' | 'sample', index: number) => {
      setError(null);
      if (kind === 'live') {
        void goLive(day.place);
        return;
      }
      // Cancel any live request still in flight.
      requestRef.current += 1;
      setBusy(false);
      setSampleIndex(index);
      const sample = SAMPLES[index] ?? DEFAULT_SAMPLE;
      setDay(sample);
      notify(`Showing the ${sample.place.name} sample day.`);
    },
    [day.place, goLive, notify],
  );

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setError('This browser cannot share a location. Search for a city instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        void goLive({
          name: 'My location',
          region: '',
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      },
      () => {
        setLocating(false);
        setError('Location permission was refused. Search for a city instead.');
      },
      { timeout: 10000 },
    );
  }, [goLive]);

  const patchOptions = useCallback((patch: Partial<PlanOptions>) => {
    setOptions((current) => sanitizeOptions({ ...current, ...patch }));
  }, []);

  const applyPatch = useCallback(
    (patch: Partial<PlanOptions>, note = describePatch(patch)) => {
      patchOptions(patch);
      notify(note);
    },
    [notify, patchOptions],
  );

  const setSelected = useCallback((hour: number) => {
    setSelectedState(Math.max(0, Math.min(23, Math.round(hour))));
  }, []);

  const setUnits = useCallback((next: Units) => setUnitsState(next), []);

  const resetJob = useCallback(() => {
    requestRef.current += 1;
    setBusy(false);
    setOptions({ ...DEFAULT_OPTIONS });
    setSampleIndex(0);
    setDay(DEFAULT_SAMPLE);
    setError(null);
    notify('Back to the Toronto sample and the default job.');
  }, [notify]);

  const clearError = useCallback(() => setError(null), []);
  const openAsk = useCallback(() => setAskOpen(true), []);
  const closeAsk = useCallback(() => setAskOpen(false), []);

  const value = useMemo<PlannerValue>(
    () => ({
      day,
      sampleIndex,
      options,
      units,
      selected,
      plan,
      best,
      limits,
      busy,
      locating,
      error,
      toast,
      askOpen,
      shareUrl,
      setSelected,
      setUnits,
      patchOptions,
      applyPatch,
      changeScenario,
      goLive: (place) => {
        void goLive(place);
      },
      locate,
      resetJob,
      clearError,
      openAsk,
      closeAsk,
      announce: notify,
    }),
    [
      day,
      sampleIndex,
      options,
      units,
      selected,
      plan,
      best,
      limits,
      busy,
      locating,
      error,
      toast,
      askOpen,
      shareUrl,
      setSelected,
      setUnits,
      patchOptions,
      applyPatch,
      changeScenario,
      goLive,
      locate,
      resetJob,
      clearError,
      openAsk,
      closeAsk,
      notify,
    ],
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner(): PlannerValue {
  const value = useContext(PlannerContext);
  if (!value) throw new Error('usePlanner must be used inside PlannerProvider');
  return value;
}
