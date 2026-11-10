const { registerSchema } = require('../src/schemas/register.schema');

const valid = {
  fullName: 'Kasun Silva',
  email: '  Kasun.Silva@Example.com ',
  mobileNumber: '077 123-4567',
  password: 'blue tea at four o clock',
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

  it.each([
    ['a short password', { password: 'short' }],
    ['a wrong email', { email: 'kasun@' }],
    ['a wrong mobile', { mobileNumber: '12345' }],
    ['no privacy consent', { privacyConsent: false }],
    ['a role field', { role: 'ADMIN' }],
  ])('rejects %s', (_name, change) => {
    expect(registerSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});
