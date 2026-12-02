// Verify email screen (CC-38, CC-30 4.3). Wireframe: CC-74 email-verified.png.
// The link is /verify-email#token=... The token is after "#", so the browser never sends
// it to a server. This page reads it, removes it from the address bar at once (so it is
// not kept in history), and sends it in the body of POST /api/auth/verify-email only when
// the user selects "Confirm my email". An email scanner that opens the link therefore
// cannot use up the token by itself.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiFetch } from '../api/client';
import { useAuth } from '../auth/auth-context';

function tokenFromLink() {
  const params = new URLSearchParams(window.location.hash.slice(1));
  return params.get('token') || '';
}

export default function VerifyEmailPage() {
  const { user, refresh } = useAuth();
  const [token] = useState(tokenFromLink); // read once, before the address bar is cleaned
  const [state, setState] = useState(token ? 'ready' : 'invalid'); // ready | sending | done | invalid
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  async function confirm() {
    setState('sending');
    try {
      const res = await apiFetch('/auth/verify-email', { method: 'POST', body: { token } });
      if (res.ok) {
        const data = await res.json();
        setMessage(data.message);
        setState('done');
        if (user) await refresh(); // the banner disappears straight away
        return;
      }
      if (res.status === 400) {
        // Only a 400 means the link itself is bad (used, expired or unknown).
        setMessage(''); // the "no longer valid" screen explains itself
        setState('invalid');
        return;
      }
      // 429 or a server error: the link may still be fine, so keep the button.
      setMessage(
        res.status === 429
          ? 'Too many attempts. Please wait a few minutes and try again.'
          : 'Something went wrong on our side. Your link may still work: please try again in a few minutes.',
      );
      setState('ready');
    } catch {
      setMessage('ChronoCare cannot be reached. Check your connection and try again.');
      setState('ready');
    }
  }

  return (
    <section className="mx-auto max-w-md space-y-4 rounded-lg bg-white p-6 shadow">
      {state === 'done' ? (
        <>
          <h1 className="text-2xl font-bold">Email address verified</h1>
          <p role="status" className="text-slate-700">
            {message}
          </p>
          <Link
            to={user ? '/' : '/login'}
            className="inline-block rounded bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700 max-md:inline-flex max-md:items-center"
          >
            {user ? 'Go to the home page' : 'Log in'}
          </Link>
        </>
      ) : state === 'invalid' ? (
        <>
          <h1 className="text-2xl font-bold">This link is no longer valid</h1>
          <p role="alert" className="text-slate-700">
            The link has already been used, has expired or is not complete.
          </p>
          <p className="text-slate-700">
            {user
              ? 'Use "Send a new link" in the yellow box at the top of the page.'
              : 'Log in and select "Send a new link" to get a new one.'}
          </p>
          {!user && (
            <Link to="/login" className="text-brand-600 underline">
              Log in
            </Link>
          )}
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold">Confirm your email address</h1>
          <p className="text-slate-700">
            Select the button to confirm that this email address is yours. You need to do this
            before you can book appointments.
          </p>
          {message && (
            <p
              role="alert"
              className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
            >
              {message}
            </p>
          )}
          <button
            type="button"
            onClick={confirm}
            disabled={state === 'sending'}
            className="w-full rounded bg-brand-600 py-2 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {state === 'sending' ? 'Confirming…' : 'Confirm my email'}
          </button>
        </>
      )}
    </section>
  );
}
