// Shown for any address that is not a known page, for example /something-wrong.
// CC-132: a large "404" in the display serif and two ways back.
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="flex flex-col items-start gap-8 rounded-[2rem] bg-mint-100 p-8 sm:flex-row sm:items-center sm:p-14">
      <p
        aria-hidden="true"
        className="cc-rise-in font-display text-8xl leading-none text-brand-900 sm:text-9xl"
      >
        404
      </p>
      <div className="space-y-4">
        <h1 className="text-3xl font-medium tracking-tight text-brand-900 sm:text-4xl">
          Page not found
        </h1>
        <p className="text-slate-700">The page you are looking for does not exist.</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/" className="btn-primary cc-press rounded-full px-5 py-3">
            Back to the home page
          </Link>
          <Link to="/doctors" className="btn-secondary cc-press rounded-full px-5 py-3">
            Find a doctor
          </Link>
        </div>
      </div>
    </section>
  );
}
