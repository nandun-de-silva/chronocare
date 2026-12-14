// Page guard (CC-34): shows the page only to a logged-in user with one of the roles.
// Hiding pages is only for convenience: every API call behind the page is checked
// again on the server by requireAuth and requireRole (CC-30 principle P2).
//   <Route path="admin" element={<RequireRole roles={['ADMIN']}><AdminPage /></RequireRole>} />
import { Link, Navigate, useLocation } from 'react-router-dom';

import { useAuth } from './auth-context';
import { LoadingState } from '../components/ui/PageStates.jsx';

export default function RequireRole({ roles, children }) {
  const { user, signedOut } = useAuth();
  const location = useLocation();

  if (user === undefined) {
    return <LoadingState message="Checking your login…" />;
  }
  if (!user) {
    // Not logged in: go to the login page, and come back here afterwards. Not after Log out
    // (the next user starts on their own dashboard), and after an ended session only for
    // the same user (FR-LOG-04, CC-34).
    const from = location.pathname + location.search;
    const state = signedOut?.loggedOut
      ? null
      : signedOut?.endedUserId
        ? { sessionEnded: true, from, endedUserId: signedOut.endedUserId }
        : { from };
    return <Navigate to="/login" replace state={state} />;
  }
  if (!roles.includes(user.role)) {
    return (
      <section className="space-y-4">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Access denied</h1>
        <p className="text-slate-600">Your account does not have access to this page.</p>
        <Link to="/" className="font-medium text-brand-700 underline">
          Back to the home page
        </Link>
      </section>
    );
  }
  return children;
}
