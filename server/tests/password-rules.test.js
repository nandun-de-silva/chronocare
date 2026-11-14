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

  describe('the blocklist file (SEC-PW-02, CC-30 4.1)', () => {
    const fs = require('fs');
    const path = require('path');
    const lines = fs
      .readFileSync(path.join(__dirname, '../src/security/common-passwords.txt'), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith('#'));

    it('has at least 100,000 passwords, as CC-30 requires', () => {
      expect(lines.length).toBeGreaterThanOrEqual(100000);
    });

    it('has no duplicate entries', () => {
      expect(new Set(lines).size).toBe(lines.length);
    });

    it('stores every entry in lower case without extra spaces', () => {
      expect(lines.every((line) => line === line.trim().toLowerCase())).toBe(true);
    });

    it('lists its sources in the header', () => {
      const header = fs
        .readFileSync(path.join(__dirname, '../src/security/common-passwords.txt'), 'utf8')
        .split(/\r?\n/)
        .filter((line) => line.startsWith('#'))
        .join('\n');
      expect(header).toMatch(/NCSC/);
      expect(header).toMatch(/xato/);
    });
  });

  it('still rejects the earlier starter entries', () => {
    expect(passwordProblem('passwordpassword', user)).toMatch(/too common/);
  });

  it('rejects a password that contains the email name', () => {
    expect(passwordProblem('my kasun.silva password', user)).toMatch(/email/);
  });

  it('rejects a password that contains part of the name', () => {
    expect(passwordProblem('silva family holiday 2026', user)).toMatch(/name/);
  });
});
