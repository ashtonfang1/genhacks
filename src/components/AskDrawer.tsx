import { useEffect, useRef, useState } from 'react';
import { askShade } from '../lib/copilot';
import { formatDate, formatMinutes } from '../lib/format';
import { sanitizeOptions } from '../lib/options';
import { usePlanner } from '../lib/store';
import type { PlanOptions, WeatherDay } from '../lib/types';

const CHIPS = ['Start at 6am', 'How many breaks?', 'How much water?', 'What about 3pm?', 'I am not acclimatised'];

interface Entry {
  question: string;
  answer: string;
}

/** One answer is only true for the job it was computed from. */
function jobKey(day: WeatherDay, options: PlanOptions): string {
  return [
    day.place.name,
    day.place.lat,
    day.place.lon,
    day.date,
    options.start,
    options.end,
    options.workload,
    options.exposure,
    options.acclimatized,
    options.crew,
    // A live refresh can change the numbers without changing the date.
    day.hours.reduce((sum, hour) => sum + hour.temp * 3 + hour.rh, 0).toFixed(1),
  ].join('|');
}

/** Slide-over assistant, available from every page. */
export default function AskDrawer() {
  const { askOpen, closeAsk, day, options, plan, applyPatch, units } = usePlanner();
  const [value, setValue] = useState('');
  const [thread, setThread] = useState<Entry[]>([]);
  const [threadKey, setThreadKey] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  // Unit changes also age an answer, because the numbers are written in it.
  const currentKey = `${jobKey(day, options)}|${units}`;

  // Drop old answers as soon as the job or the day changes.
  useEffect(() => {
    if (threadKey !== null && threadKey !== currentKey) {
      setThread([]);
      setThreadKey(null);
    }
  }, [currentKey, threadKey]);

  useEffect(() => {
    if (!askOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeAsk();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      clearTimeout(timer);
      previous?.focus?.();
    };
  }, [askOpen, closeAsk]);

  function send(question: string) {
    const text = question.trim();
    if (!text) return;
    const reply = askShade(text, day, options, units);
    const nextOptions = reply.patch ? sanitizeOptions({ ...options, ...reply.patch }) : options;
    setThread((current) => [...current.slice(-3), { question: text, answer: reply.text }]);
    setThreadKey(`${jobKey(day, nextOptions)}|${units}`);
    setValue('');
    if (reply.patch) applyPatch(reply.patch);
  }

  if (!askOpen) return null;

  return (
    <>
      <button
        type="button"
        className="drawer-backdrop"
        tabIndex={-1}
        aria-label="Close Ask Shade"
        onClick={closeAsk}
      />
      <aside className="drawer" ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="ask-title">
        <header className="drawer-head">
          <div>
            <h2 id="ask-title" className="kicker">
              Ask Shade
            </h2>
            <p>
              {day.place.name} · {formatDate(day.date)}
            </p>
          </div>
          <button type="button" className="drawer-close" onClick={closeAsk} aria-label="Close">
            ×
          </button>
        </header>

        <div className="drawer-body">
          <p className="ask-intro">
            Ask about this shift. Answers come from the same engine as the plan, and some of them change it.
          </p>
          <p className="drawer-now">
            Now: <strong>{formatMinutes(plan.totalWorkMin)}</strong> on the clock,{' '}
            <strong>{formatMinutes(plan.shadeRestMin)}</strong> in shade,{' '}
            <strong>{plan.breakCount}</strong> {plan.breakCount === 1 ? 'break' : 'breaks'}.
            {plan.stopMin > 0 && (
              <>
                {' '}
                <strong>{formatMinutes(plan.stopMin)}</strong> stopped.
              </>
            )}
          </p>

          <div className="thread" aria-live="polite">
            {thread.length === 0 ? (
              <p className="drawer-empty">Try “start at 6am”, or ask about a single hour.</p>
            ) : (
              thread.map((entry, index) => (
                <div className="exchange" key={`${entry.question}-${index}`}>
                  <p className="question">{entry.question}</p>
                  <p className="answer">{entry.answer}</p>
                </div>
              ))
            )}
          </div>

          <div className="chips">
            {CHIPS.map((chip) => (
              <button key={chip} type="button" className="chip" onClick={() => send(chip)}>
                {chip}
              </button>
            ))}
          </div>
        </div>

        <form
          className="ask-form drawer-form"
          onSubmit={(event) => {
            event.preventDefault();
            send(value);
          }}
        >
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Make the shift start at 7"
            aria-label="Ask about the plan"
          />
          <button type="submit" aria-label="Send">
            Ask
          </button>
        </form>
      </aside>
    </>
  );
}
