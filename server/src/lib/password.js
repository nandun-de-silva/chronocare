// Password hashing (CC-30 4.1, CC-9 SEC-PW-03).
// 1. Normalise the text (NFC), so the same password typed on different keyboards matches.
// 2. HMAC-SHA-256 with the server's secret pepper -> 32 bytes -> Base64 (44 plain characters).
//    bcrypt only reads the first 72 bytes, so this step makes every character count.
// 3. bcrypt with cost 12. bcrypt makes its own random salt and stores it inside the hash.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');

const COST = 12;

// A real bcrypt hash of a random value. Used when there is no password to check,
// so a wrong email takes as long to answer as a wrong password (CC-30 4.4).
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), COST);

function preHash(password) {
  return crypto
    .createHmac('sha256', env.PASSWORD_PEPPER)
    .update(password.normalize('NFC'))
    .digest('base64');
}

async function hashPassword(password) {
  return bcrypt.hash(preHash(password), COST);
}

// hash is null for accounts that have not been set up yet (UC-48).
async function verifyPassword(password, hash) {
  const ok = await bcrypt.compare(preHash(password), hash || DUMMY_HASH);
  return Boolean(hash) && ok;
}

module.exports = { hashPassword, verifyPassword };
