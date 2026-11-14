# ChronoCare end-to-end tests (CC-82)

These tests open the real website in a browser with **Selenium WebDriver** and check what a user sees. They support CC-10 NFR-RESP-03 (works in Chrome, Edge and Firefox). Unit and API tests stay in `server/tests` and `client/src` (Jest and Vitest).

## Run the smoke test

1. Install everything once from the repository root: `npm ci`
2. Start the website in one terminal: `npm run dev` (or `npm run dev -w client` for the website only)
3. In a second terminal, from the repository root:

```powershell
npm run test:e2e
```

Expected result:

```text
✔ home page opens with the ChronoCare title
✔ home page shows the welcome heading
ℹ pass 2
ℹ fail 0
```

The first run takes longer: Selenium Manager downloads the driver that matches your browser. You need the browser itself installed.

## Other browsers and options

| Setting | Example (PowerShell) | Default |
|---|---|---|
| Browser | `$env:E2E_BROWSER="MicrosoftEdge"; npm run test:e2e` or `"firefox"` | `chrome` |
| Show the browser window | `$env:E2E_HEADLESS="false"; npm run test:e2e` | hidden (headless) |
| Website address | `$env:E2E_BASE_URL="http://localhost:5173"` | `http://localhost:5173` |

In cmd use `set E2E_BROWSER=firefox` and then `npm run test:e2e`.

Checked on 14 Nov 2026: both tests pass in Chrome, Edge and Firefox on Windows 11.

## Adding tests

- One file per feature in `e2e/tests/`, named `*.test.js` (for example `login.test.js`).
- Tests use Node's built-in test runner (`node:test`) and `assert`, so there is nothing else to install.
- Find elements the way a user would: by heading, label or button text, not by CSS class.
- These tests are not part of CI yet (CI has no browser or running website). Run them before a release and before each sprint review (CC-36 test plan, section 3).
