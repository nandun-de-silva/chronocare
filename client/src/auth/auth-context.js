// Who is logged in, shared with every page (CC-33).
// The React app never sees the session cookie (it is HttpOnly); it asks the API
// GET /api/auth/me instead. Showing or hiding things here is only for convenience:
// the API checks every request itself (CC-30 principle P2).
import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

// user: null = not logged in, undefined = still checking.
export function useAuth() {
  return useContext(AuthContext);
}
