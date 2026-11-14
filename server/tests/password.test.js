// Unit tests for password hashing (CC-9 SEC-PW-03, CC-30 4.1).
const { hashPassword, verifyPassword } = require('../src/lib/password');

describe('password hashing', () => {
  it('never stores the password itself and accepts the right one', async () => {
    const hash = await hashPassword('blue tea at four o clock');

    expect(hash).not.toContain('blue tea');
    expect(hash.startsWith('$2')).toBe(true);
    expect(await verifyPassword('blue tea at four o clock', hash)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hashPassword('blue tea at four o clock');

    expect(await verifyPassword('blue tea at five o clock', hash)).toBe(false);
  });

  it('gives a different hash each time for the same password (random salt)', async () => {
    const a = await hashPassword('the same long passphrase');
    const b = await hashPassword('the same long passphrase');

    expect(a).not.toBe(b);
  });

  it("uses every character, even past bcrypt's 72-byte limit", async () => {
    const long = 'ශ්‍රී ලංකාව '.repeat(8); // Sinhala letters use 3 bytes each
    const hash = await hashPassword(long + 'A');

    expect(await verifyPassword(long + 'B', hash)).toBe(false);
  });

  it('never accepts a login for an account with no password yet', async () => {
    expect(await verifyPassword('anything at all here', null)).toBe(false);
  });
});
