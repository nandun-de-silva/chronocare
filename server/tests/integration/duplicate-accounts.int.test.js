// Duplicate accounts on a real MySQL database (CC-88).
// CC-2 FR-DUP-01 to FR-DUP-03; CC-30 section 4.2. The mocked tests in tests/register.test.js
// check the service's logic; these check that MySQL itself refuses the duplicates.
const request = require('supertest');
const app = require('../../src/app');
const { getCurrentNotice } = require('../../src/services/privacy.service');
const { prisma, tag, randomNic, createPatient } = require('./helpers');

const UNIQUE_VIOLATION = { code: 'P2002' };

afterAll(() => prisma.$disconnect());

describe('unique keys in MySQL (FR-DUP-01, FR-DUP-02)', () => {
  test('a second account with the same email is refused', async () => {
    const first = await createPatient();
    await expect(createPatient({ email: first.email })).rejects.toMatchObject(UNIQUE_VIOLATION);
  });

  test('the email key ignores upper and lower case (utf8mb4_unicode_ci)', async () => {
    const first = await createPatient();
    await expect(createPatient({ email: first.email.toUpperCase() })).rejects.toMatchObject(
      UNIQUE_VIOLATION,
    );
  });

  test('a second patient with the same NIC number is refused', async () => {
    const first = await createPatient();
    await expect(createPatient({ nicNumber: first.patient.nicNumber })).rejects.toMatchObject(
      UNIQUE_VIOLATION,
    );
  });

  test('a second patient with the same passport number is refused', async () => {
    const passportNumber = `P${tag()}`.toUpperCase();
    await createPatient({ passportNumber });
    await expect(createPatient({ passportNumber })).rejects.toMatchObject(UNIQUE_VIOLATION);
  });

  test('patients without a passport number do not clash (NULL is not a duplicate)', async () => {
    await createPatient({ passportNumber: null });
    await expect(createPatient({ passportNumber: null })).resolves.toBeDefined();
  });
});

describe('POST /api/auth/register on MySQL (FR-DUP-03)', () => {
  const register = (body) =>
    request(app).post('/api/auth/register').set('X-ChronoCare-Request', '1').send(body);

  test('two registrations with the same email at the same moment create one account', async () => {
    const notice = await getCurrentNotice();
    const t = tag();
    const body = {
      fullName: 'Amaya Perera',
      email: `amaya.${t}@cc88.test`,
      mobileNumber: '0771234567',
      nicNumber: randomNic(),
      password: `Clinic visit ${t} by the river`,
      privacyConsent: true,
      privacyNoticeVersion: notice.version,
    };

    // Same email, different NIC: only the email clashes.
    const [a, b] = await Promise.all([
      register(body),
      register({ ...body, nicNumber: randomNic() }),
    ]);

    expect(a.status).toBe(202);
    expect(b.status).toBe(202);
    expect(a.body).toEqual(b.body); // same answer, so nobody learns the email exists
    expect(await prisma.user.count({ where: { email: body.email } })).toBe(1);
  });
});
