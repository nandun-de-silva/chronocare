// Shown for any address that is not a known page, for example /something-wrong.
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Page not found</h1>
      <p className="text-slate-600">The page you are looking for does not exist.</p>
      <Link to="/" className="font-medium text-brand-700 underline">
        Back to the home page
      </Link>
    </section>
  );
}
