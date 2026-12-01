// Journey: find a doctor, open the profile, book a free time, see it on the dashboard,
// reschedule it, then cancel it (CC-59; CC-36 E level). The test makes its own doctor,
// clinic, free times and patient (lib/data.js), so it does not depend on the seed data.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { By, until } = require('selenium-webdriver');

const { startBrowser } = require('../lib/browser');
const { ui } = require('../lib/ui');
const { prisma, createDoctorWithSlots, createPatient } = require('../lib/data');
const { setPassword, logIn } = require('../lib/steps');

let driver;
let page;
let f; // the doctor, clinic and free times
let patient;
let reference;

// The free-time buttons on a profile or reschedule page (aria-pressed marks them).
const slotButtons = () =>
  driver.wait(
    until.elementsLocated(
      By.xpath(`//button[@aria-pressed][contains(normalize-space(.), "${f.clinic.name}")]`),
    ),
    10000,
  );

before(async () => {
  f = await createDoctorWithSlots();
  patient = await createPatient();
  driver = await startBrowser();
  page = ui(driver);
  await setPassword(page, patient.passwordLink);
  await logIn(page, patient.email);
  await page.waitForPath('/dashboard');
});

after(async () => {
  if (driver) await driver.quit();
  await prisma.$disconnect();
});

test('TC-SRCH-02 TC-SRCH-11 searching by name and specialisation finds the doctor, and the result opens the profile', async () => {
  await page.open('/doctors');
  await page.heading('Find a doctor');
  await page.type('Doctor name', f.doctor.name);
  await page.choose('Specialisation', f.service.specialisation.name);
  await page.submit('Show results');
  // The name also shows at once as a filter chip, so wait for the result's own button.
  const profile = await driver.wait(
    until.elementLocated(
      By.xpath(
        `//button[starts-with(@aria-label, "View profile of")][contains(@aria-label, "${f.tag}")]`,
      ),
    ),
    10000,
  );
  await profile.click();
  await page.waitForPath(`/doctors/${f.doctor.id}`);
});

test('TC-DPROF-02 TC-DPROF-03 TC-DPROF-04 TC-DPROF-06 the profile shows the doctor, clinic, consultation type and free times', async () => {
  await page.heading(f.doctor.name);
  const text = await page.bodyText();
  assert.ok(text.includes(f.service.specialisation.name), 'specialisation missing');
  assert.ok(text.includes(f.clinic.name), 'clinic missing');
  assert.ok(text.includes(f.type.name), 'consultation type missing');
  assert.equal((await slotButtons()).length, 4); // the four free 15-minute times
});

test('TC-DPROF-07 TC-BOOK-01 TC-BOOK-04 the patient books a free time and gets a reference', async () => {
  const [first] = await slotButtons();
  await first.click();
  await page.click('Continue to booking');
  await page.heading('Booking summary');
  await page.choose('Service', f.service.name);
  await page.choose('Consultation type', f.type.name);
  await page.click('Reserve appointment slot');
  await page.click('Confirm appointment');

  await page.heading('Appointment confirmed');
  const saved = await prisma.appointment.findFirstOrThrow({
    where: { patientId: patient.patientId },
    orderBy: { id: 'desc' },
  });
  assert.equal(saved.status, 'Confirmed');
  reference = saved.reference;
  await page.see(reference); // the reference shown is the one saved
});

test('TC-PDASH-02 TC-PDASH-04 TC-PDASH-05 TC-PDASH-08 the dashboard lists the appointment and opens its details', async () => {
  await page.open('/dashboard');
  await page.heading('Welcome');
  const text = await page.see(f.doctor.name);
  assert.ok(text.includes(f.clinic.name));
  assert.ok(text.includes('Confirmed'));
  await page.click('View details');
  await page.heading('Appointment details');
  await page.see(reference);
});

test('TC-RSC-01 the patient moves the appointment to another free time with the same doctor', async () => {
  const before = await prisma.appointment.findFirstOrThrow({
    where: { reference },
    include: { lastTimeSlot: true },
  });
  await page.click('Reschedule appointment');
  await page.heading('Reschedule appointment');
  const [other] = await slotButtons();
  await other.click();
  await page.click('Reschedule appointment');
  await page.heading('Appointment details');

  const after = await prisma.appointment.findFirstOrThrow({
    where: { reference },
    include: { lastTimeSlot: true },
  });
  assert.equal(after.status, 'Rescheduled');
  assert.notEqual(after.lastTimeSlot.id, before.lastTimeSlot.id);
});

test('TC-RSC-04 the patient cancels the appointment after confirming, and the time is free again', async () => {
  await page.click('Cancel appointment');
  const dialog = await driver.wait(until.elementLocated(By.css('[role="dialog"]')), 10000);
  await page.choose('Reason', "I can't make it");
  await dialog
    .findElement(By.xpath('.//button[contains(normalize-space(.), "Cancel appointment")]'))
    .click();
  await page.see('Your appointment is cancelled');

  const saved = await prisma.appointment.findFirstOrThrow({ where: { reference } });
  assert.equal(saved.status, 'Cancelled');
  assert.equal(await prisma.slotAllocation.count({ where: { appointmentId: saved.id } }), 0);
});
