// Password content rules that Zod cannot check alone (CC-9 SEC-PW-02).
// Returns a message saying what is wrong, or null if the password is fine.
const fs = require('fs');
const path = require('path');

// About 154,000 common and breached passwords (NCSC 100k, xato 100k, sources in the file header).
// Loaded once when the server starts; checked in memory, no outside service.
const COMMON = new Set(
  fs
    .readFileSync(path.join(__dirname, '../security/common-passwords.txt'), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line && !line.startsWith('#')),
);

function passwordProblem(password, { email, fullName }) {
  const p = password.normalize('NFC').toLowerCase();

  if (COMMON.has(p)) {
    return 'This password is too common. Please choose a different one.';
  }

  const emailName = (email || '').split('@')[0].toLowerCase();
  if (emailName.length >= 3 && p.includes(emailName)) {
    return 'Your password must not contain your email address.';
  }

  const nameParts = (fullName || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((part) => part.length >= 3);
  if (nameParts.some((part) => p.includes(part))) {
    return 'Your password must not contain your name.';
  }

  return null;
}

module.exports = { passwordProblem };
