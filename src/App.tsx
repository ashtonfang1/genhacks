import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import AskDrawer from './components/AskDrawer';
import { formatDate, formatHour } from './lib/format';
import { Link, ROUTES, routeMeta, useRoute } from './lib/router';
import { usePlanner } from './lib/store';
import UnitsToggle from './components/UnitsToggle';
import ConditionsPage from './pages/ConditionsPage';
import GuidePage from './pages/GuidePage';
import JobPage from './pages/JobPage';
import MethodPage from './pages/MethodPage';
import NotFoundPage from './pages/NotFoundPage';
import PlanPage from './pages/PlanPage';
import PrintSheet from './components/PrintSheet';

const SAMPLE_NOTE_ROUTES = new Set(['/conditions', '/guide', '/method']);

const ICONS: Record<string, ReactNode> = {
  '/plan': (
    <>
      <rect x="4" y="3.5" width="16" height="17" rx="2.5" />
      <path d="M8.5 9h7M8.5 13h7M8.5 17h4" />
    </>
  ),
  '/conditions': (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" />
    </>
  ),
  '/job': (
    <>
      <path d="M4 7h9M18.5 7H20M4 12h3.5M12.5 12H20M4 17h9M18.5 17H20" />
      <circle cx="15.5" cy="7" r="2.2" />
      <circle cx="10" cy="12" r="2.2" />
      <circle cx="15.5" cy="17" r="2.2" />
    </>
  ),
  '/guide': (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v18H6.5A2.5 2.5 0 0 1 4 18.5z" />
      <path d="M12 3h5.5A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5H12" />
    </>
  ),
  '/method': (
    <>
      <path d="M9 3h6M10 3v6l-4.6 8.2A2 2 0 0 0 7.2 20h9.6a2 2 0 0 0 1.8-2.8L14 9V3" />
      <path d="M8 15h8" />
    </>
  ),
};

function TabIcon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[path]}
    </svg>
  );
}

function BrandMark() {
  return (
    <a className="brand" href="#/plan" aria-label="Shade — open the plan">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 3v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M3 21c2-3.2 5.3-4.8 9-4.8s7 1.6 9 4.8z" fill="currentColor" />
      </svg>
      <span>shade</span>
      <span className="brand-dot">.</span>
    </a>
  );
}

function renderPage(path: string) {
  switch (path) {
    case '/plan':
      return <PlanPage />;
    case '/conditions':
      return <ConditionsPage />;
    case '/job':
      return <JobPage />;
    case '/guide':
      return <GuidePage />;
    case '/method':
      return <MethodPage />;
    default:
      return <NotFoundPage />;
  }
}

export default function App() {
  const path = useRoute();
  const { day, options, error, toast, openAsk, clearError } = usePlanner();
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const meta = routeMeta(path);
    document.title = !meta
      ? 'Page not found · Shade'
      : path === '/plan'
        ? 'Shade — a heat plan, not a heat warning'
        : `${meta.title} · Shade`;
  }, [path]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const heading = pageRef.current?.querySelector('h1');
    if (!heading) return;
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }, [path]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="shell topbar-inner">
          <BrandMark />

          <nav className="nav" aria-label="Main">
            {ROUTES.map((route) => {
              const active = route.path === path;
              return (
                <Link
                  key={route.path}
                  to={route.path}
                  className={`nav-link${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {route.label}
                </Link>
              );
            })}
          </nav>

          <div className="topbar-right">
            <UnitsToggle />
            <button type="button" className="ask-btn" onClick={openAsk}>
              Ask Shade
            </button>
          </div>
        </div>
      </header>

      <div className="docket-bar">
        <div className="shell docket-inner">
          <span className="docket-kicker">Shift docket</span>
          <span className="docket-place">
            {day.place.name}
            {day.place.region ? `, ${day.place.region}` : ''}
          </span>
          <span className="docket-item docket-date">{formatDate(day.date)}</span>
          <span className="docket-item docket-shift">
            {formatHour(options.start)}–{formatHour(options.end)}
          </span>
          <span className="docket-item docket-crew">
            {options.crew} {options.crew === 1 ? 'person' : 'people'}
          </span>
          <span className={`docket-state${day.source === 'live' ? ' is-live' : ''}`}>
            {day.source === 'live' ? 'Live forecast' : 'Sample day'}
          </span>
        </div>
      </div>

      <nav className="tabbar" aria-label="Pages">
        <div className="tabbar-inner">
          {ROUTES.map((route) => {
            const active = route.path === path;
            return (
              <Link
                key={route.path}
                to={route.path}
                className={`tab${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <TabIcon path={route.path} />
                <span>{route.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="shell page-main">
        {error && (
          <p className="error-banner" role="status">
            <span>{error}</span>
            <button type="button" className="banner-close" onClick={clearError} aria-label="Dismiss message">
              ×
            </button>
          </p>
        )}
        {day.source === 'sample' && SAMPLE_NOTE_ROUTES.has(path) && (
          <p className="shell-note">
            <strong>Sample archive day.</strong> {formatDate(day.date)}, not today.{' '}
            <Link to="/job">Switch to live →</Link>
          </p>
        )}
        <div className="page-body" key={path} ref={pageRef}>
          {renderPage(path)}
        </div>
      </main>

      <PrintSheet />

      <footer className="footer-shell">
        <div className="shell footer">
          <div className="footer-brand">
            <BrandMark />
            <p>A heat plan, not a heat warning.</p>
          </div>
          <nav className="footer-nav" aria-label="All pages">
            {ROUTES.map((route) => (
              <Link key={route.path} to={route.path}>
                {route.label}
              </Link>
            ))}
          </nav>
          <p className="footer-warn">
            Screening only. Not medical advice. Measure WBGT on site when the decision is close.
          </p>
          <p className="footer-meta">
            Built for GenHacks 2026 · Healthcare &amp; Environmental track · no account, no API key, all maths in
            the browser.
          </p>
        </div>
      </footer>

      <AskDrawer />
      <div className="toast" role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
