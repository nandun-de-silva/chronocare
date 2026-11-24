// Encrypts the TOTP secret with AES-256-GCM (CC-30 4.8). The user ID is bound to the
// ciphertext, so a secret copied onto another user's row cannot be decrypted.
const crypto = require('crypto');

const env = require('../config/env');
const { httpError } = require('./http-error');

function key() {
  if (!env.MFA_ENCRYPTION_KEY) {
    throw httpError(503, 'MFA_NOT_CONFIGURED', 'Two-step sign-in is not configured.');
  }
  return Buffer.from(env.MFA_ENCRYPTION_KEY, 'hex');
}

function encryptSecret(secret, userId) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(String(userId)));
  const data = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return ['v1', iv, cipher.getAuthTag(), data].map((p) => p.toString('base64url')).join('.');
}

function decryptSecret(stored, userId) {
  const [, iv, tag, data] = stored.split('.').map((p, i) => (i ? Buffer.from(p, 'base64url') : p));
  const decipher = crypto.createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAAD(Buffer.from(String(userId)));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

module.exports = { encryptSecret, decryptSecret };
