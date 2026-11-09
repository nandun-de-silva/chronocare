const { passwordProblem } = require('../src/lib/password-rules');

const user = { email: 'kasun.silva@example.com', fullName: 'Kasun Silva' };

describe('passwordProblem', () => {
  it('accepts a good passphrase', () => {
    expect(passwordProblem('blue tea at four o clock', user)).toBeNull();
  });

  it('rejects a common password (any letter case)', () => {
    expect(passwordProblem('PasswordPassword', user)).toMatch(/too common/);
  });

  it('rejects a password that contains the email name', () => {
    expect(passwordProblem('my kasun.silva password', user)).toMatch(/email/);
  });

  it('rejects a password that contains part of the name', () => {
    expect(passwordProblem('silva family holiday 2026', user)).toMatch(/name/);
  });
});
