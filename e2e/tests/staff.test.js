// Journeys: a patient's support request, a receptionist booking for a patient, and an
// administrator deactivating and reactivating a doctor; plus role blocking for staff
// (CC-59; CC-36 E level). Each test makes its own fictional data (lib/data.js).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { By, until } = require('selenium-webdriver');

const { startBrowser } = require('../lib/browser');
const { ui } = require('../lib/ui');
const { prisma, tag, createDoctorWithSlots, createPatient, createStaff } = require('../lib/data');
const { setPassword, logIn, logOut } = require('../lib/steps');

let driver;
let page;
let f;
let desk; // one receptionist and one administrator for the whole file: setting up an
let admin; // account is rate-limited (10 calls per 15 minutes per IP, CC-30 section 7)

// Where login took the user: waits until the page has left /login, then returns the path.
const landedOn = async () => {
  await driver.wait(async () => (await page.path()) !== '/login', 10000, 'never left /login');
  return page.path();
};

before(async () => {
  f = await createDoctorWithSlots();
  desk = await createStaff('RECEPTIONIST', f.clinic.id);
  admin = await createStaff('ADMIN');
  driver = await startBrowser();
  page = ui(driver);
  await setPassword(page, desk.passwordLink);
  await setPassword(page, admin.passwordLink);
});

after(async () => {
  if (driver) await driver.quit();
  await prisma.$disconnect();
});

test('TC-SUP-01 a patient sends a support request and sees it saved as Open', async () => {
  const patient = await createPatient();
  const subject = `Parking question ${tag()}`;
  await setPassword(page, patient.passwordLink);
  await logIn(page, patient.email);
  await page.waitForPath('/dashboard');

  await page.open('/support/new');
  await page.heading('Contact support');
  await page.choose('Request type', 'Inquiry');
  await page.type('Subject', subject);
  await page.type('Message', 'Is there parking near the clinic?');
  await page.submit('Send request');

  await page.heading(subject);
  await page.see('Open');
  const saved = await prisma.supportRequest.findFirstOrThrow({ where: { subject } });
  assert.equal(saved.status, 'OPEN');
  await logOut(driver, page);
});

test('TC-REC-01 TC-REC-04 TC-RBAC-05 a receptionist finds a patient and books them in, and cannot open admin pages', async () => {
  const patient = await createPatient();
  await logIn(page, desk.email);
  await page.see(`Hi, ${desk.name}`);

  // FR-REC-01: the reception day view (where login lands is checked in TC-LOG-04 below).
  await page.open('/reception');
  await page.see('Find patient');
  await page.open('/reception/patients');
  await page.heading('Find patient');
  await page.type('Name, phone, reference, NIC or passport', patient.name);
  await page.submit('Search');
  await page.see(patient.name);
  await page.click('Book');

  await page.heading(`Book for ${patient.name}`);
  await page.choose('Doctor', f.doctor.name);
  await page.choose('Clinic', f.clinic.name);
  await page.choose('Service', f.service.name);
  await page.choose('Consultation type', f.type.name);
  const time = await driver.wait(
    until.elementLocated(
      By.xpath('//button[@aria-pressed][contains(., " am") or contains(., " pm")]'),
    ),
    10000,
  );
  await time.click();
  await page.click('Book ');

  // The booking page's own heading also has the name, so wait for the appointment page.
  await driver.wait(
    async () => (await page.path()).startsWith('/reception/appointments/'),
    10000,
    'the booking never opened the appointment page',
  );
  await page.heading(patient.name);
  const saved = await prisma.appointment.findFirstOrThrow({
    where: { patientId: patient.patientId },
  });
  assert.equal(saved.status, 'Confirmed'); // reception bookings are confirmed at once

  const menu = await driver.findElement(By.css('header')).getText();
  assert.ok(!menu.includes('Admin'), 'the reception menu shows Admin');
  await page.open('/admin');
  await page.heading('Access denied');
  await logOut(driver, page);
});

test('TC-ADM-07 an administrator deactivates a doctor with no future appointments, then reactivates them', async () => {
  const own = await createDoctorWithSlots(); // a doctor with no bookings at all
  await logIn(page, admin.email);

  await page.see(`Hi, ${admin.name}`);
  await page.open(`/admin/doctors/${own.doctor.id}`);
  await page.see('Deactivate doctor'); // the doctor has loaded
  await page.clickExact('Deactivate');
  await page.see(`Deactivate Dr ${own.doctor.name}?`);
  await page.clickExact('Deactivate doctor');
  await page.see('Doctor deactivated.');
  let saved = await prisma.doctor.findUniqueOrThrow({
    where: { id: own.doctor.id },
    include: { user: true },
  });
  assert.deepEqual([saved.isActive, saved.user.isActive], [false, false]);

  await page.clickExact('Reactivate doctor');
  await page.see('Doctor reactivated.');
  saved = await prisma.doctor.findUniqueOrThrow({
    where: { id: own.doctor.id },
    include: { user: true },
  });
  assert.deepEqual([saved.isActive, saved.user.isActive], [true, true]);
  await logOut(driver, page);
});

// FR-LOG-04 (Must): after login each user goes to the dashboard for their role. The patient
// case is in account.test.js. On develop ae80048 LoginPage.jsx sends staff to "/" (fixed in CC-106).
for (const [role, dashboard] of [
  ['receptionist', '/reception'],
  ['administrator', '/admin'],
]) {
  test(`TC-LOG-04 after logging in, a ${role} lands on ${dashboard}`, async () => {
    const user = role === 'receptionist' ? desk : admin;
    await logIn(page, user.email);
    await page.see(`Hi, ${user.name}`);
    assert.equal(await landedOn(), dashboard);
    await logOut(driver, page);
  });
}

// After Log out, the page the last user was on must not decide where the next user lands
// (same tab, real Log out button). Found by CC-59 on 1 Dec 2026.
test('TC-LOG-04 after an administrator logs out on an admin page, the next user lands on their own dashboard', async () => {
  await logIn(page, admin.email);
  await page.see(`Hi, ${admin.name}`);
  await page.open('/admin/users');
  await page.heading('User accounts');
  await logOut(driver, page);

  await logIn(page, desk.email);
  await page.see(`Hi, ${desk.name}`);
  assert.equal(await landedOn(), '/reception');
  await logOut(driver, page);
});
