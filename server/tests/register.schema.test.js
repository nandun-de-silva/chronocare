const { registerSchema } = require('../src/schemas/register.schema');

const valid = {
  fullName: 'Kasun Silva',
  email: '  Kasun.Silva@Example.com ',
  mobileNumber: '077 123-4567',
  nicNumber: '199012345678',
  password: 'blue tea at four o clock',
  privacyNoticeVersion: 'TEST-1.0',
  privacyConsent: true,
};

describe('registerSchema', () => {
  it('accepts a valid form and cleans the email and mobile', () => {
    const r = registerSchema.parse(valid);
    expect(r.email).toBe('kasun.silva@example.com');
    expect(r.mobileNumber).toBe('0771234567');
  });

  it('stores an old-style NIC in upper case', () => {
    const r = registerSchema.parse({ ...valid, nicNumber: '901234567v' });
    expect(r.nicNumber).toBe('901234567V');
  });

  // AS-02 agreed at CC-16: NIC or passport is required.
  const withoutNic = () => {
    const form = { ...valid };
    delete form.nicNumber;
    return form;
  };

  it('accepts a passport instead of an NIC and stores it in capitals', () => {
    const r = registerSchema.parse({ ...withoutNic(), passportNumber: 'n 1234567' });
    expect(r.passportNumber).toBe('N1234567');
  });

  it('rejects a form with neither NIC nor passport, on the NIC field', () => {
    const r = registerSchema.safeParse(withoutNic());
    expect(r.success).toBe(false);
    expect(r.error.issues[0].path).toEqual(['nicNumber']);
  });

  it.each([
    ['a short password', { password: 'short' }],
    ['a wrong email', { email: 'kasun@' }],
    ['a wrong mobile', { mobileNumber: '12345' }],
    ['no privacy consent', { privacyConsent: false }],
    ['a role field', { role: 'ADMIN' }],
    ['a passport with symbols', { passportNumber: 'N12-345/67' }],
  ])('rejects %s', (_name, change) => {
    expect(registerSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});
