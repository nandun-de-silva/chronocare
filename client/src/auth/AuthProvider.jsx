// Loads the logged-in user once when the app opens, and offers refresh and logout.
import { useCallback, useEffect, useMemo, useState } from 'react';

import { apiFetch } from '../api/client';
import { AuthContext } from './auth-context';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking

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
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ user, refresh, logout }), [user, refresh, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
