// Every call from the React app to the API goes through apiFetch (CC-30 section 7).
// It adds the X-ChronoCare-Request header that the API's CSRF check (checkOrigin)
// requires on every POST, PUT, PATCH and DELETE, and sends JSON bodies.
// It also tells the rest of the app about the session (CC-34):
//   API_ACTIVITY  - a logged-in request reached the server (restarts the idle timer)
//   SESSION_ENDED - the server answered 401 (the session is gone)
export const API_ACTIVITY = 'chronocare:api-activity';
export const SESSION_ENDED = 'chronocare:session-ended';

export async function apiFetch(path, { body, headers, ...options } = {}) {
  // Headers keeps what the caller passed (a plain object or a Headers object) and
  // ignores upper or lower case, so a caller's Content-Type is never duplicated.
  const allHeaders = new Headers(headers);
  allHeaders.set('X-ChronoCare-Request', '1'); // always sent, the CSRF check needs it
  if (body !== undefined && !allHeaders.has('Content-Type')) {
    allHeaders.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers: allHeaders,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  // requireAuth marks answers that counted as activity on the server.
  if (res.headers.get('X-Session-Active') === '1') {
    window.dispatchEvent(new Event(API_ACTIVITY));
  }
  // A wrong password is also 401, but that is not an ended session.
  if (res.status === 401 && path !== '/auth/login' && path !== '/auth/mfa/verify') {
    window.dispatchEvent(new Event(SESSION_ENDED));
  }
  return res;
}
