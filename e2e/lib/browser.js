// Starts the browser for the end-to-end tests (CC-59, CC-82).
// E2E_BROWSER: chrome (default), MicrosoftEdge or firefox (CC-10 NFR-RESP-03).
// E2E_HEADLESS=false shows the window.
// CHROMEDRIVER_PATH / MSEDGEDRIVER_PATH / GECKODRIVER_PATH: a driver you downloaded yourself.
// Without one, Selenium Manager finds or downloads the driver that matches the browser.
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const edge = require('selenium-webdriver/edge');
const firefox = require('selenium-webdriver/firefox');

const BROWSER = process.env.E2E_BROWSER || 'chrome';
const HEADLESS = process.env.E2E_HEADLESS !== 'false';
// A desktop window; the responsive checks (NFR-RESP-01) set their own sizes.
const WIDTH = 1280;
const HEIGHT = 900;

async function startBrowser() {
  const chromeOptions = new chrome.Options().addArguments(`--window-size=${WIDTH},${HEIGHT}`);
  const edgeOptions = new edge.Options().addArguments(`--window-size=${WIDTH},${HEIGHT}`);
  const firefoxOptions = new firefox.Options()
    .addArguments(`--width=${WIDTH}`)
    .addArguments(`--height=${HEIGHT}`);
  if (HEADLESS) {
    chromeOptions.addArguments('--headless=new');
    edgeOptions.addArguments('--headless=new');
    firefoxOptions.addArguments('-headless');
  }

  const builder = new Builder()
    .forBrowser(BROWSER)
    .setChromeOptions(chromeOptions)
    .setEdgeOptions(edgeOptions)
    .setFirefoxOptions(firefoxOptions);
  if (process.env.CHROMEDRIVER_PATH) {
    builder.setChromeService(new chrome.ServiceBuilder(process.env.CHROMEDRIVER_PATH));
  }
  if (process.env.MSEDGEDRIVER_PATH) {
    builder.setEdgeService(new edge.ServiceBuilder(process.env.MSEDGEDRIVER_PATH));
  }
  if (process.env.GECKODRIVER_PATH) {
    builder.setFirefoxService(new firefox.ServiceBuilder(process.env.GECKODRIVER_PATH));
  }
  return builder.build();
}

module.exports = { BROWSER, startBrowser };
