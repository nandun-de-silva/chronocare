// Login sessions (CC-30 section 3, CC-9 SEC-SES-01 to 04).
// The browser holds one HttpOnly cookie, cc_session, with a signed JWT that contains
// only the session token (sid) and the user ID (sub). The database stores only the
// SHA-256 hash of the token, so a copy of the database contains no usable sessions.
// The role is NOT in the cookie: it is read from the database on every request.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('./prisma');
const env = require('../config/env');

const COOKIE = 'cc_session';
const IDLE_MS = 30 * 60 * 1000; // 30 minutes idle (agreed at CC-16)
const ABSOLUTE_MS = 8 * 60 * 60 * 1000; // 8 hours in total (agreed at CC-16)
const TOUCH_MS = 60 * 1000; // update lastActivityAt at most once a minute
const JWT_OPTIONS = { algorithm: 'HS256', issuer: 'chronocare-api', audience: 'chronocare-web' };

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const cookieOptions = () => ({
  httpOnly: true, // scripts cannot read it (stops theft by XSS)
  secure: env.NODE_ENV === 'production', // HTTPS only in production
  sameSite: 'lax', // not sent on cross-site form posts (CSRF)
  path: '/api', // only sent to the API
});

// Creates a new session row and returns the signed cookie value (SEC-SES-04: new ID per login).
// db can be a transaction, so the session is created together with the login updates.
async function createSession(db, { userId, ip, userAgent }) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  await db.userSession.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      ipAddress: ip || null,
      userAgent: userAgent ? userAgent.slice(0, 500) : null,
      lastActivityAt: new Date(now),
      expiresAt: new Date(now + ABSOLUTE_MS),
    },
  });
  const signed = jwt.sign({ sid: token, sub: String(userId) }, env.JWT_SECRET, {
    ...JWT_OPTIONS,
    expiresIn: Math.floor(ABSOLUTE_MS / 1000),
  });
  return signed;
}

function setSessionCookie(res, signed) {
  res.cookie(COOKIE, signed, { ...cookieOptions(), maxAge: ABSOLUTE_MS });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE, cookieOptions());
}

// Reads the cookie and checks it (CC-30 3.3). Returns the session and user, or null.
// Every failure returns null, so the caller always sends the same generic 401.
// CC-34 wraps this in the requireAuth middleware.
async function loadSession(req) {
  const signed = req.cookies?.[COOKIE];
  if (!signed) return null;

  let claims;
  try {
    // Algorithm fixed to HS256: "none" and any other algorithm are refused.
    claims = jwt.verify(signed, env.JWT_SECRET, { ...JWT_OPTIONS, algorithms: ['HS256'] });
  } catch {
    return null; // wrong signature, expired or wrong claims: refused before any database read
  }

  const session = await prisma.userSession.findUnique({
    where: { tokenHash: hashToken(String(claims.sid)) },
    select: {
      id: true,
      userId: true,
      lastActivityAt: true,
      expiresAt: true,
      revokedAt: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          isActive: true,
          emailVerifiedAt: true,
          role: { select: { code: true } },
          patient: { select: { id: true } },
          doctor: { select: { id: true } },
          receptionistClinics: { where: { isActive: true }, select: { clinicId: true } },
        },
      },
    },
  });
  if (!session || session.revokedAt || String(session.userId) !== claims.sub) return null;

  const now = Date.now();
  const idle = now - session.lastActivityAt.getTime() > IDLE_MS;
  const expired = now >= session.expiresAt.getTime();
  if (idle || expired || !session.user.isActive) {
    await revokeSession(session.id); // end it, so it can never be used again
    return null;
  }

  if (now - session.lastActivityAt.getTime() > TOUCH_MS) {
    await prisma.userSession.update({
      where: { id: session.id },
      data: { lastActivityAt: new Date(now) },
    });
  }

  const { user } = session;
  return {
    sessionId: session.id,
    user: {
      userId: user.id,
      role: user.role.code,
      patientId: user.patient?.id ?? null,
      doctorId: user.doctor?.id ?? null,
      clinicIds: user.receptionistClinics.map((rc) => rc.clinicId),
      fullName: user.fullName,
      email: user.email,
      emailVerified: Boolean(user.emailVerifiedAt),
    },
  };
}

async function revokeSession(sessionId) {
  await prisma.userSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

module.exports = {
  COOKIE,
  IDLE_MS,
  ABSOLUTE_MS,
  hashToken,
  createSession,
  setSessionCookie,
  clearSessionCookie,
  loadSession,
  revokeSession,
};
