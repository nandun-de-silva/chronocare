// Finds things the way a user does: by heading, label, link or button text (e2e/README.md).
// Every wait has a time limit, so a broken page fails the test instead of hanging it.
const { By, until } = require('selenium-webdriver');

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';
const WAIT_MS = Number(process.env.E2E_WAIT_MS || 10000);

// XPath string literal that is safe for any text (quotes included).
function xpathText(text) {
  if (!text.includes("'")) return `'${text}'`;
  if (!text.includes('"')) return `"${text}"`;
  return `concat('${text.split("'").join(`', "'", '`)}')`;
}

function ui(driver) {
  const find = (locator) => driver.wait(until.elementLocated(locator), WAIT_MS);
  // CC-121: React may replace an element between finding it and checking it (for example when a
  // page's data arrives). Selenium then throws StaleElementReferenceError; look it up again
  // instead of failing, until the same time limit runs out.
  const visible = async (locator) => {
    const deadline = Date.now() + WAIT_MS;
    for (;;) {
      try {
        const el = await find(locator);
        await driver.wait(until.elementIsVisible(el), Math.max(deadline - Date.now(), 1));
        return el;
      } catch (error) {
        if (error.name !== 'StaleElementReferenceError' || Date.now() > deadline) throw error;
      }
    }
  };

  return {
    open: (path) => driver.get(`${BASE_URL}${path}`),
    path: async () => new URL(await driver.getCurrentUrl()).pathname,

    // A heading (h1 to h3) whose text contains the words.
    heading: (text) =>
      visible(
        By.xpath(
          `//*[self::h1 or self::h2 or self::h3][contains(normalize-space(.), ${xpathText(text)})]`,
        ),
      ),

    // The input, select or textarea that a <label> names (by "for", or the one inside it).
    async field(labelText) {
      const label = await visible(
        By.xpath(`//label[contains(normalize-space(.), ${xpathText(labelText)})]`),
      );
      const id = await label.getAttribute('for');
      if (id) return visible(By.id(id));
      return label.findElement(By.xpath('.//input|.//select|.//textarea'));
    },
    async type(labelText, value) {
      const el = await this.field(labelText);
      await el.clear();
      await el.sendKeys(value);
    },
    async choose(labelText, optionText) {
      const select = await this.field(labelText);
      await driver.wait(
        until.elementLocated(
          By.xpath(`//option[contains(normalize-space(.), ${xpathText(optionText)})]`),
        ),
        WAIT_MS,
      );
      const option = await select.findElement(
        By.xpath(`.//option[contains(normalize-space(.), ${xpathText(optionText)})]`),
      );
      await option.click();
    },

    // A button (or a link styled as one) whose text contains the words, once it is enabled.
    async button(text) {
      const el = await visible(
        By.xpath(
          `//button[contains(normalize-space(.), ${xpathText(text)})] | //a[contains(normalize-space(.), ${xpathText(text)})]`,
        ),
      );
      await driver.wait(until.elementIsEnabled(el), WAIT_MS);
      return el;
    },
    async click(text) {
      const el = await this.button(text);
      await driver.executeScript('arguments[0].scrollIntoView({block: "center"})', el);
      await el.click();
    },
    // A button whose whole text is exactly these words.
    async clickExact(text) {
      const el = await visible(By.xpath(`//button[normalize-space(.)=${xpathText(text)}]`));
      await driver.wait(until.elementIsEnabled(el), WAIT_MS);
      await driver.executeScript('arguments[0].scrollIntoView({block: "center"})', el);
      await el.click();
    },
    // The form's own submit button (the menu can have a link with the same words).
    async submit(text) {
      const el = await visible(
        By.xpath(
          `//form//button[@type="submit"][contains(normalize-space(.), ${xpathText(text)})]`,
        ),
      );
      await driver.wait(until.elementIsEnabled(el), WAIT_MS);
      await driver.executeScript('arguments[0].scrollIntoView({block: "center"})', el);
      await el.click();
    },
    link: (text) => visible(By.xpath(`//a[contains(normalize-space(.), ${xpathText(text)})]`)),

    // Waits until the page text contains the words, and returns the page text.
    async see(text) {
      await driver.wait(
        async () => (await driver.findElement(By.css('body')).getText()).includes(text),
        WAIT_MS,
        `the page never showed "${text}"`,
      );
      return driver.findElement(By.css('body')).getText();
    },
    bodyText: () => driver.findElement(By.css('body')).getText(),
    waitForPath: (pathname) =>
      driver.wait(
        async () => new URL(await driver.getCurrentUrl()).pathname === pathname,
        WAIT_MS,
        `never reached ${pathname}`,
      ),
  };
}

module.exports = { BASE_URL, ui };
