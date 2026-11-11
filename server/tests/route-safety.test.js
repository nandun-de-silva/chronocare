// Route safety test (CC-34, CC-9 SEC-AC-01, CC-30 5.2). It fails, and CI blocks the
// merge, if (a) a public router has a route that is not on the agreed public list, or
// (b) any route on the protected router answers without a login.
// It does not read handler code: it lists the routes Express has and calls them.
const request = require('supertest');

jest.mock('../src/lib/prisma', () => ({
  userSession: { findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
}));

const app = require('../src/app');
const { PUBLIC, PROTECTED, PUBLIC_ROUTES } = require('../src/routes');

// Every "METHOD /path" on the routers in a mount table. Route files must not nest
// other routers; if one does, add it to the table in routes/index.js instead.
function listRoutes(mounts) {
  const routes = [];
  for (const [base, router] of mounts) {
    for (const layer of router.stack) {
      if (!layer.route) {
        if (layer.name === 'router') {
          throw new Error(`Nested router under ${base}: list it in routes/index.js instead`);
        }
        continue; // plain middleware such as requireRole(...)
      }
      const path = layer.route.path === '/' ? base : `${base}${layer.route.path}`;
      for (const method of Object.keys(layer.route.methods)) {
        if (method !== '_all') routes.push(`${method.toUpperCase()} ${path}`);
      }
    }
  }
  return routes;
}

describe('route safety', () => {
  it('the public routers hold exactly the agreed public routes', () => {
    expect(listRoutes(PUBLIC).sort()).toEqual([...PUBLIC_ROUTES].sort());
  });

  const protectedRoutes = listRoutes(PROTECTED);

  it('there are protected routes to check', () => {
    expect(protectedRoutes.length).toBeGreaterThan(0);
  });

  it.each(protectedRoutes)('%s answers 401 without a login', async (route) => {
    const [method, path] = route.split(' ');
    const url = `/api${path.replace(/:[^/]+/g, '1')}`; // fill :id style parameters

    const res = await request(app)
      [method.toLowerCase()](url)
      .set('X-ChronoCare-Request', '1') // pass the CSRF check, so the login check is tested
      .send({});

    expect(res.status).toBe(401);
  });
});
