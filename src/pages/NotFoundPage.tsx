import { Link } from '../lib/router';

export default function NotFoundPage() {
  return (
    <section className="page-head notfound">
      <p className="eyebrow">404 · Not found</p>
      <h1>This page is in the shade.</h1>
      <p className="lead">The link may be old. Your job and your plan are still here.</p>
      <p className="notfound-action">
        <Link className="btn-primary" to="/plan">
          Open the plan
        </Link>
      </p>
    </section>
  );
}
