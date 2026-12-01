// Steps that several journeys share.
const { By } = require('selenium-webdriver');

const { PASSWORD } = require('./data');

// Opens a one-time link (password reset or account set-up) and chooses PASSWORD.
async function setPassword(page, link) {
  await page.open(link);
  const field = await page.field('password');
  await field.sendKeys(PASSWORD);
  await page.submit('');
  // Both pages go to the login page once the password is saved. Wait for that, or a
  // following page.open() could cut the request off before it finishes.
  try {
    await page.waitForPath('/login');
  } catch (err) {
    // Say what the page showed instead, so the failure explains itself.
    err.message += `
Page at ${await page.path()}:
${(await page.bodyText()).slice(0, 600)}`;
    throw err;
  }
}

async function logIn(page, email, password = PASSWORD) {
  await page.open('/login');
  await page.heading('Log in');
  await page.type('Email', email);
  await page.type('Password', password);
  await page.submit('Log in');
}

async function logOut(driver, page) {
  const button = await driver.findElement(
    By.xpath('//header//button[normalize-space(.)="Log out"]'),
  );
  await button.click();
  await page.waitForPath('/login');
}

module.exports = { setPassword, logIn, logOut };
