// Journey: register, verify the email, log in, log out, and what a patient may not open
// (CC-59; CC-36 E level). Needs the website, the API and Mailpit running (e2e/README.md).
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { By } = require('selenium-webdriver');

const { startBrowser } = require('../lib/browser');
const { ui } = require('../lib/ui');
const { linkFromEmail } = require('../lib/mailpit');
const { prisma, PASSWORD, tag } = require('../lib/data');
const { logIn, logOut } = require('../lib/steps');

let driver;
let page;
const t = tag();
const patient = {
  name: `Kamala Testregister ${t}`,
  email: `register.${t}@cc59.test`,
  mobile: '0771234567',
  nic: `${198012345000 + (Date.now() % 1000)}`.slice(0, 12),
};

before(async () => {
  driver = await startBrowser();
  page = ui(driver);
});

after(async () => {
  if (driver) await driver.quit();
  await prisma.$disconnect();
});

test('TC-REG-01 TC-PRV-01 a new patient registers after reading and accepting the privacy notice', async () => {
  await page.open('/register');
  await page.heading('Create your account');
  await page.type('Full name', patient.name);
  await page.type('Email address', patient.email);
  await page.type('Mobile number', patient.mobile);
  await page.type('NIC number', patient.nic);
  await page.type('Password (required)', PASSWORD);
  const consent = await driver.findElement(By.name('privacyConsent'));
  await page.see('I confirm that I have read the privacy notice');
  await driver.wait(async () => consent.isEnabled(), 10000, 'the privacy notice never loaded');
  await consent.click();
  await page.submit('Create account');

  await page.heading('Registration received');
  const saved = await prisma.user.findUniqueOrThrow({
    where: { email: patient.email },
    include: { privacyConsents: true },
  });
  assert.equal(saved.emailVerifiedAt, null);
  assert.equal(saved.privacyConsents.length, 1); // PRV-01: consent kept with its version
});

test('TC-SEC-ID-01 the link in the verification email verifies the account', async () => {
  const link = await linkFromEmail(patient.email, 'Verify your ChronoCare email address');
  await driver.get(link);
  // The link only opens the page; the patient confirms with a button (so a mail scanner
  // that opens links cannot verify an account).
  await page.heading('Confirm your email address');
  await page.click('Confirm my email');
  await page.heading('Email address verified');
  const saved = await prisma.user.findUniqueOrThrow({ where: { email: patient.email } });
  assert.notEqual(saved.emailVerifiedAt, null);
});

test('TC-LOG-04 TC-PDASH-01 after logging in, the patient lands on their dashboard', async () => {
  await logIn(page, patient.email);
  await page.waitForPath('/dashboard');
  await page.heading('Welcome');
  assert.ok((await page.bodyText()).includes(patient.name.split(' ')[0]));
});

test('TC-RBAC-05 a patient sees no Admin or Reception menu and cannot open those pages', async () => {
  const menu = await driver.findElement(By.css('header')).getText();
  assert.ok(!menu.includes('Admin'), 'the patient menu shows Admin');
  assert.ok(!menu.includes('Find patient'), 'the patient menu shows reception links');
  for (const path of ['/admin', '/reception']) {
    await page.open(path);
    await page.heading('Access denied');
  }
});

test('TC-LOG-05 after logging out, protected pages ask for a login again', async () => {
  await page.open('/dashboard');
  await page.heading('Welcome');
  await logOut(driver, page);
  await page.open('/dashboard');
  await page.waitForPath('/login');
  await page.heading('Log in');
});
