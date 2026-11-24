// Time-based one-time passwords (RFC 6238; CC-30 4.8). Node's crypto does the HMAC, so no
// extra security library is needed: 6 digits, 30-second step, HMAC-SHA-1.
const crypto = require('crypto');

const STEP_SECONDS = 30;
const DIGITS = 6;
const DRIFT_STEPS = 1; // the code's own step, or one either side
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

function base32Decode(text) {
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of text) {
    const index = BASE32.indexOf(char);
    if (index < 0) throw new Error('Invalid base32 value');
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
    value &= (1 << bits) - 1;
  }
  return Buffer.from(bytes);
}

const generateSecret = () => base32Encode(crypto.randomBytes(20));
const stepAt = (now = new Date()) => Math.floor(now.getTime() / 1000 / STEP_SECONDS);

// secret is a Buffer; digits can be changed so the RFC's 8-digit test values can be used.
function hotp(secret, counter, digits = DIGITS) {
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const hash = crypto.createHmac('sha1', secret).update(message).digest();
  const offset = hash[hash.length - 1] & 15;
  const number = hash.readUInt32BE(offset) & 0x7fffffff;
  return String(number % 10 ** digits).padStart(digits, '0');
}

const codeForStep = (base32Secret, step) => hotp(base32Decode(base32Secret), step);

// Returns the matching time step if it is newer than the last accepted one, otherwise null.
// That rule is the replay protection: the same code, or an older one, never works twice.
function matchStep(base32Secret, code, { now = new Date(), lastUsedStep = null } = {}) {
  const current = stepAt(now);
  const given = Buffer.from(String(code));
  let matched = null;
  for (let step = current - DRIFT_STEPS; step <= current + DRIFT_STEPS; step += 1) {
    const expected = Buffer.from(codeForStep(base32Secret, step));
    const same = expected.length === given.length && crypto.timingSafeEqual(expected, given);
    if (same && matched === null && (lastUsedStep === null || step > lastUsedStep)) {
      matched = step;
    }
  }
  return matched;
}

function otpauthUrl(base32Secret, email) {
  const label = encodeURIComponent(`ChronoCare:${email}`);
  const query = new URLSearchParams({
    secret: base32Secret,
    issuer: 'ChronoCare',
    algorithm: 'SHA1',
    digits: String(DIGITS),
    period: String(STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${query}`;
}

module.exports = {
  base32Encode,
  base32Decode,
  codeForStep,
  generateSecret,
  hotp,
  matchStep,
  otpauthUrl,
  stepAt,
};
