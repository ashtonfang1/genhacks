import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Link2, Printer } from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { crewMessage } from '../lib/message';
import { usePlanner } from '../lib/store';

type Copied = 'message' | 'link' | null;

/** Print, text the crew, or send the job to another phone. */
export default function ShareCard() {
  const { day, options, plan, units, shareUrl, announce } = usePlanner();
  const [copied, setCopied] = useState<Copied>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const message = useMemo(() => crewMessage(day, options, plan, units), [day, options, plan, units]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function flash(kind: Copied) {
    setCopied(kind);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2200);
  }

  async function copy(kind: Exclude<Copied, null>, text: string, note: string) {
    const ok = await copyText(text);
    if (ok) {
      flash(kind);
      announce(note);
    } else {
      announce('The browser blocked the copy. Open the preview and copy the text by hand.');
    }
  }

  return (
    <section className="card share-card" aria-labelledby="share-title">
      <div className="card-head">
        <h2 id="share-title" className="kicker">
          Take it to site
        </h2>
        <span className="hint">Print, text, or send the job</span>
      </div>

      <div className="share-actions">
        <button type="button" className="share-btn" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" />
          <span>
            <strong>Print the shift card</strong>
            <em>One page for the wall or the truck</em>
          </span>
        </button>
        <button
          type="button"
          className="share-btn"
          onClick={() => void copy('message', message, 'Crew message copied. Paste it into your crew chat.')}
        >
          <Copy size={16} aria-hidden="true" />
          <span>
            <strong>{copied === 'message' ? 'Copied' : 'Copy the crew message'}</strong>
            <em>Short enough for a text or a radio call</em>
          </span>
        </button>
        <button
          type="button"
          className="share-btn"
          onClick={() => void copy('link', shareUrl, 'Job link copied. It opens with the same settings.')}
        >
          <Link2 size={16} aria-hidden="true" />
          <span>
            <strong>{copied === 'link' ? 'Copied' : 'Copy the job link'}</strong>
            <em>Opens on another phone</em>
          </span>
        </button>
      </div>

      <details className="preview">
        <summary>Read the crew message</summary>
        <pre className="preview-text">{message}</pre>
      </details>

      <p className="card-note">
        The link carries the job settings and the place, not the forecast. A live plan is fetched again on the other
        phone, so its numbers can change.
      </p>
    </section>
  );
}
