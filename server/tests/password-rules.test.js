const { passwordProblem } = require('../src/lib/password-rules');

const user = { email: 'kasun.silva@example.com', fullName: 'Kasun Silva' };

describe('passwordProblem', () => {
  it('accepts a good passphrase', () => {
    expect(passwordProblem('blue tea at four o clock', user)).toBeNull();
  });

  it('rejects a common password (any letter case)', () => {
    expect(passwordProblem('PasswordPassword', user)).toMatch(/too common/);
  });

  it('rejects passwords from the NCSC breached-password list', () => {
    expect(passwordProblem('1q2w3e4r5t6y7u8i9o0p', user)).toMatch(/too common/);
    expect(passwordProblem('123456789987654321', user)).toMatch(/too common/);
  });

  it('loads the full list, not only a starter list (SEC-PW-02)', () => {
    const fs = require('fs');
    const path = require('path');
    const lines = fs
      .readFileSync(path.join(__dirname, '../src/security/common-passwords.txt'), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith('#'));
    expect(lines.length).toBeGreaterThan(10000);
    expect(lines.every((line) => line.length >= 15 && line.length <= 64)).toBe(true);
  });

  it('rejects a password that contains the email name', () => {
    expect(passwordProblem('my kasun.silva password', user)).toMatch(/email/);
  });

  it('rejects a password that contains part of the name', () => {
    expect(passwordProblem('silva family holiday 2026', user)).toMatch(/name/);
  });
});
