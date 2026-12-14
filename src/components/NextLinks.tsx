import { Link } from '../lib/router';

interface Props {
  links: { to: string; label: string; hint: string }[];
}

/** Two large links to the next useful page, so the app flows. */
export default function NextLinks({ links }: Props) {
  return (
    <nav className="next-links" aria-label="More pages">
      {links.map((item) => (
        <Link key={item.to} to={item.to} className="next-link">
          <span>{item.hint}</span>
          <strong>{item.label} →</strong>
        </Link>
      ))}
    </nav>
  );
}
