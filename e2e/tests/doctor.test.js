// Journey: a doctor logs in, sees today's appointments, opens one, marks it Completed and
// adds a private note; cancelled ones are labelled; admin and reception pages are refused
// (CC-59 with CC-106; CC-36 E level). The test makes its own doctor, patient and
// appointments (lib/data.js).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { By, until } = require('selenium-webdriver');

const { startBrowser } = require('../lib/browser');
const { ui } = require('../lib/ui');
const {
  prisma,
  createDoctorWithSlots,
  createPatient,
  doctorSetupLink,
  createTodaysAppointments,
} = require('../lib/data');
const { setPassword, logIn, logOut } = require('../lib/steps');

const REASON = 'Follow-up for a cough';
const NOTE = 'Chest clear. Rest and fluids.';

let driver;
let page;
let f;
let patient;
let today;

before(async () => {
  f = await createDoctorWithSlots();
  patient = await createPatient();
  today = await createTodaysAppointments(f, patient, REASON);
  driver = await startBrowser();
  page = ui(driver);
  await setPassword(page, await doctorSetupLink(f));
});

after(async () => {
  if (driver) await driver.quit();
  await prisma.$disconnect();
});

test('TC-LOG-04 TC-DOC-01 after logging in, the doctor lands on their dashboard with today’s appointment', async () => {
  await logIn(page, f.doctor.email);
  await page.waitForPath('/doctor');
  await page.heading('My appointments');
  await page.see(patient.name);
});

test('TC-DOC-08 a cancelled appointment today is labelled and cannot be opened', async () => {
  await page.see('Cancelled: not an active booking');
  const open = await driver.findElements(
    By.xpath(`//a[@aria-label="Open the appointment with ${patient.name}"]`),
  );
  assert.equal(open.length, 1, 'only the active appointment has an Open link');
});

test('TC-DOC-03 opening the appointment shows the patient, the reason and the reference', async () => {
  const open = await driver.wait(
    until.elementLocated(By.xpath(`//a[@aria-label="Open the appointment with ${patient.name}"]`)),
    10000,
  );
  await open.click();
  await page.waitForPath(`/doctor/appointments/${today.started.id}`);
  await page.heading(patient.name);
  const text = await page.see(REASON);
  assert.ok(text.includes(today.started.reference), 'reference missing');
});

test('TC-DOC-04 the doctor marks the started appointment Completed', async () => {
  await page.clickExact('Mark as Completed');
  await page.see('Marked as Completed.');
  const saved = await prisma.appointment.findUniqueOrThrow({ where: { id: today.started.id } });
  assert.equal(saved.status, 'Completed');
});

test('TC-DOC-05 the doctor adds a private note, and sees it again only on request', async () => {
  await page.type('Notes', NOTE);
  await page.submit('Save note');
  await page.see('Note saved.');
  const saved = await prisma.consultationNote.findUniqueOrThrow({
    where: { appointmentId: today.started.id },
  });
  assert.equal(saved.notes, NOTE);

  await driver.navigate().refresh();
  await page.heading(patient.name);
  assert.ok(!(await page.bodyText()).includes(NOTE), 'the note shows before Show note');
  await page.clickExact('Show note');
  await page.see(NOTE);
});

test('TC-RBAC-05 a doctor sees no Admin or Reception menu and cannot open those pages', async () => {
  const menu = await driver.findElement(By.css('header')).getText();
  assert.ok(!menu.includes('Admin'), 'the doctor menu shows Admin');
  assert.ok(!menu.includes('Find patient'), 'the doctor menu shows reception links');
  for (const path of ['/admin', '/reception']) {
    await page.open(path);
    await page.heading('Access denied');
  }
  await page.open('/doctor');
  await page.heading('My appointments'); // the header has loaded
  await logOut(driver, page);
});
