// TOTP and secret encryption (CC-91). The HOTP and TOTP values are the published test
// vectors from RFC 4226 and RFC 6238, so the maths is checked against the standard.
const { decryptSecret, encryptSecret } = require('../src/lib/mfa-crypto');
const {
  base32Decode,
  base32Encode,
  codeForStep,
  hotp,
  matchStep,
  otpauthUrl,
  stepAt,
} = require('../src/lib/totp');
const { mfaVerifySchema } = require('../src/schemas/mfa.schema');

const RFC_SECRET = Buffer.from('12345678901234567890');

describe('RFC test vectors', () => {
  it.each([
    [0, '755224'],
    [1, '287082'],
    [9, '520489'],
  ])('HOTP counter %i', (counter, expected) => {
    expect(hotp(RFC_SECRET, counter)).toBe(expected);
  });

  it.each([
    [59, '94287082'],
    [1111111109, '07081804'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
  ])('TOTP at %i seconds', (seconds, expected) => {
    expect(hotp(RFC_SECRET, stepAt(new Date(seconds * 1000)), 8)).toBe(expected);
  });
});

describe('matchStep', () => {
  const secret = base32Encode(RFC_SECRET);
  const now = new Date(1234567890 * 1000);
  const step = stepAt(now);

  it('round-trips base32', () => {
    expect(base32Decode(secret)).toEqual(RFC_SECRET);
  });

  it.each([-1, 0, 1])('accepts a code %i steps from now', (drift) => {
    expect(matchStep(secret, codeForStep(secret, step + drift), { now })).toBe(step + drift);
  });

  it.each([-2, 2])('refuses a code %i steps from now', (drift) => {
    expect(matchStep(secret, codeForStep(secret, step + drift), { now })).toBeNull();
  });

  it('refuses the same or an older step (replay)', () => {
    const code = codeForStep(secret, step);
    expect(matchStep(secret, code, { now, lastUsedStep: step })).toBeNull();
    expect(matchStep(secret, code, { now, lastUsedStep: step + 1 })).toBeNull();
    expect(matchStep(secret, code, { now, lastUsedStep: step - 1 })).toBe(step);
  });

  it('builds the URL that authenticator apps read', () => {
    const url = otpauthUrl(secret, 'admin@example.com');
    expect(url).toContain('otpauth://totp/ChronoCare%3Aadmin%40example.com?');
    expect(url).toContain('issuer=ChronoCare');
    expect(url).toContain('digits=6');
    expect(url).toContain('period=30');
  });
});

describe('secret encryption', () => {
  it('round-trips and does not contain the secret', () => {
    const stored = encryptSecret('JBSWY3DPEHPK3PXP', 7);
    expect(stored).not.toContain('JBSWY3DPEHPK3PXP');
    expect(decryptSecret(stored, 7)).toBe('JBSWY3DPEHPK3PXP');
  });

  it('cannot be moved to another user', () => {
    expect(() => decryptSecret(encryptSecret('JBSWY3DPEHPK3PXP', 7), 8)).toThrow();
  });

  it('fits the database column', () => {
    expect(encryptSecret(base32Encode(RFC_SECRET), 2147483647).length).toBeLessThan(255);
  });
});

describe('verify body', () => {
  it.each([
    [{ code: '123456' }, true],
    [{ recoveryCode: 'ABCD-EFGH-JKLM-NPQR' }, true],
    [{ code: '12345' }, false],
    [{}, false],
    [{ code: '123456', recoveryCode: 'ABCD-EFGH-JKLM-NPQR' }, false],
    [{ code: '123456', userId: 1 }, false],
  ])('%j -> %s', (body, valid) => {
    expect(mfaVerifySchema.safeParse(body).success).toBe(valid);
  });
});
