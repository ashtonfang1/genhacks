import { useEffect, useState } from 'react';
import type { AnchorHTMLAttributes, ReactNode } from 'react';

export interface RouteMeta {
  path: string;
  label: string;
  title: string;
}

/** Every page in the app, in navigation order. */
export const ROUTES: RouteMeta[] = [
  { path: '/plan', label: 'Plan', title: 'Plan' },
  { path: '/conditions', label: 'Conditions', title: 'Conditions' },
  { path: '/job', label: 'Job', title: 'The job' },
  { path: '/guide', label: 'Guide', title: 'Guide' },
  { path: '/method', label: 'Method', title: 'Method' },
];

const DEFAULT_PATH = '/plan';

export function readPath(hash: string): string {
  const raw = hash.replace(/^#/, '').split('?')[0];
  if (!raw) return DEFAULT_PATH;
  const path = raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
  if (path === '' || path === '/') return DEFAULT_PATH;
  return path.startsWith('/') ? path : `/${path}`;
}

/** The current page path, kept in sync with the address bar. */
export function useRoute(): string {
  const [path, setPath] = useState(() => readPath(window.location.hash));

  useEffect(() => {
    const onChange = () => setPath(readPath(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return path;
}

export function routeMeta(path: string): RouteMeta | null {
  return ROUTES.find((route) => route.path === path) ?? null;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  children: ReactNode;
}

/** An internal link. A real href, so open-in-new-tab and the keyboard work. */
export function Link({ to, children, ...rest }: LinkProps) {
  return (
    <a href={`#${to}`} {...rest}>
      {children}
    </a>
  );
}
