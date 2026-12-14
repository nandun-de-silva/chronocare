// Smoke test (CC-82): open the home page in a real browser and check it loads.
// Needs the website running first (npm run dev). It is not part of CI yet.
// Browser: E2E_BROWSER=chrome (default), MicrosoftEdge or firefox (CC-10 NFR-RESP-03).
// Selenium Manager downloads the matching browser driver on the first run.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const edge = require('selenium-webdriver/edge');
const firefox = require('selenium-webdriver/firefox');

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const BROWSER = process.env.E2E_BROWSER || 'chrome';
const HEADLESS = process.env.E2E_HEADLESS !== 'false'; // E2E_HEADLESS=false shows the window

let driver;

before(async () => {
  const chromeOptions = new chrome.Options();
  const edgeOptions = new edge.Options();
  const firefoxOptions = new firefox.Options();
  if (HEADLESS) {
    chromeOptions.addArguments('--headless=new');
    edgeOptions.addArguments('--headless=new');
    firefoxOptions.addArguments('-headless');
  }

  driver = await new Builder()
    .forBrowser(BROWSER)
    .setChromeOptions(chromeOptions)
    .setEdgeOptions(edgeOptions)
    .setFirefoxOptions(firefoxOptions)
    .build();
});

after(async () => {
  if (driver) await driver.quit();
});

test('home page opens with the ChronoCare title', async () => {
  await driver.get(BASE_URL);
  assert.equal(await driver.getTitle(), 'ChronoCare');
});

test('home page shows the welcome heading', async () => {
  await driver.get(BASE_URL);
  const heading = await driver.wait(until.elementLocated(By.css('h1')), 10000);
  assert.equal(await heading.getText(), 'Welcome to ChronoCare');
});
