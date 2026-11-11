// Every call from the React app to the API goes through apiFetch (CC-30 section 7).
// It adds the X-ChronoCare-Request header that the API's CSRF check (checkOrigin)
// requires on every POST, PUT, PATCH and DELETE, and sends JSON bodies.
export function apiFetch(path, { body, headers, ...options } = {}) {
  return fetch(`/api${path}`, {
    ...options,
    headers: {
      'X-ChronoCare-Request': '1',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}
