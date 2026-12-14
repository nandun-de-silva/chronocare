// Loads the logged-in user once when the app opens, and offers refresh and logout.
// It also notices when the server has ended the session (CC-34): any 401 while a
// user was logged in sends them to the login page with "Your session has ended".
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { API_ACTIVITY, SESSION_ENDED, apiFetch } from '../api/client';
import { AuthContext } from './auth-context';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [lastActivity, setLastActivity] = useState(() => Date.now());
  const userRef = useRef(user);
  // Why nobody is logged in, until the login page is reached (FR-LOG-04, CC-34):
  // null, { loggedOut: true } after Log out, or { endedUserId } after the server ended it.
  // RequireRole reads it, so the protected page that is still on screen for a moment is not
  // saved as the page to return to (Log out), or is saved only for that user (ended).
  const [signedOut, setSignedOut] = useState(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Asks the API who is logged in. 401 means nobody.
  const refresh = useCallback(async () => {
    try {
      const res = await apiFetch('/auth/me');
      const data = res.ok ? await res.json() : null;
      setUser(data?.user ?? null);
      return data?.user ?? null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  // Ends the session on the server (CC-30 4.5), then forgets the user here.
  const logout = useCallback(async () => {
    userRef.current = null; // a 401 from an already-ended session is not "session ended"
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } finally {
      setSignedOut({ loggedOut: true });
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onActivity = () => setLastActivity(Date.now());
    const onEnded = () => {
      if (!userRef.current) return; // nobody was logged in: nothing has ended
      const endedUserId = userRef.current.id;
      userRef.current = null;
      setSignedOut({ endedUserId });
      setUser(null);
      // Remember the page they were on, so logging in again takes them back to it
      // (only the same user: LoginPage checks endedUserId).
      const from = window.location.pathname + window.location.search;
      navigate('/login', { state: { sessionEnded: true, from, endedUserId } });
    };
    window.addEventListener(API_ACTIVITY, onActivity);
    window.addEventListener(SESSION_ENDED, onEnded);
    return () => {
      window.removeEventListener(API_ACTIVITY, onActivity);
      window.removeEventListener(SESSION_ENDED, onEnded);
    };
  }, [navigate]);

  // Once the login page is on screen, the next protected page saves itself as usual.
  useEffect(() => {
    if (pathname === '/login' && signedOut) setSignedOut(null);
  }, [pathname, signedOut]);

  const value = useMemo(
    () => ({ user, lastActivity, refresh, logout, signedOut }),
    [user, lastActivity, refresh, logout, signedOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
