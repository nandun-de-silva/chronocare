// Every call from the React app to the API goes through apiFetch (CC-30 section 7).
// It adds the X-ChronoCare-Request header that the API's CSRF check (checkOrigin)
// requires on every POST, PUT, PATCH and DELETE, and sends JSON bodies.
// It also tells the rest of the app about the session (CC-34):
//   API_ACTIVITY  - a logged-in request reached the server (restarts the idle timer)
//   SESSION_ENDED - the server answered 401 (the session is gone)
export const API_ACTIVITY = 'chronocare:api-activity';
export const SESSION_ENDED = 'chronocare:session-ended';

export async function apiFetch(path, { body, headers, ...options } = {}) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'X-ChronoCare-Request': '1',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  // requireAuth marks answers that counted as activity on the server.
  if (res.headers.get('X-Session-Active') === '1') {
    window.dispatchEvent(new Event(API_ACTIVITY));
  }
  // A wrong password is also 401, but that is not an ended session.
  if (res.status === 401 && path !== '/auth/login') {
    window.dispatchEvent(new Event(SESSION_ENDED));
  }
  return res;
}
