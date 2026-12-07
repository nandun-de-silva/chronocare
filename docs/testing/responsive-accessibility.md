# ChronoCare responsive and accessibility test report (CC-61)

| | |
| --- | --- |
| Ticket | CC-61 Responsive and accessibility checks |
| Owner | Hirunie |
| Plan | `docs/testing/CC-36-test-plan.md`: levels X and M; NFR-RESP-01 to 03 and NFR-ACC-01 to 03 (lines 111, 121, 122, 590 to 595) |
| System tested | **Before:** `develop` `22494dd` (with CC-106, PR #97). **After:** a local check copy, not `develop` itself: `develop` `826a9c6` (which has the header fix, PR #106) plus the app code of this branch (`5881521`) plus a fix for the two clinic pages that is **not** in this branch (CC-117, section 5). Our own build on the test laptop, fictional accounts only (`@cc59.test`), in a throwaway MySQL database whose name ends in `_test`. |
| Status | **Draft, 1 Dec 2026.** Automatic checks on the final code done in Chrome 158 and Edge 158 (section 5). Manual checks **TO FILL** (section 6). **NOT RUN:** Firefox, real phones, a screen reader, Lighthouse, and on the final code the phone device mode and the real booking-page run (section 7). |

## 1. How we tested

| Check | Requirement | How |
| --- | --- | --- |
| Width | NFR-RESP-01 | For each page and width: `document.documentElement.scrollWidth` against `window.innerWidth`, after the page has loaded and its width has stopped changing. A page **fits** when it is not wider than the window (no sideways scrolling). Measured again with the header hidden, to tell header problems from page problems. |
| Phone device mode | NFR-RESP-03 | The plan allows browser device mode when no phone is available (CC-36 line 70). Chrome DevTools emulation with a phone screen, touch, pixel ratio and user agent: "iPhone" 390 x 844 at 3x (Safari user agent) and "Android" 412 x 915 at 2.625x (Chrome on Android user agent). Same width measurement. |
| Automatic accessibility rules | NFR-ACC-01, NFR-ACC-03 | axe-core 4.10.2 (Deque, MPL-2.0), rules tagged WCAG 2.0 and 2.1 A and AA, on every page at 360 and 1280 px. This includes colour contrast (4.5:1), names of buttons, links and form fields, image text alternatives, headings and landmarks. axe was loaded from a downloaded copy outside the repository (sha512 checked against the npm registry); nothing was added to `package.json`. |
| Tap targets | NFR-RESP-02 | At 360 px, the size of every link, button and form control. Links inside a sentence are left out (WCAG 2.5.5 exception). A checkbox counts as big enough when its label is. |
| Keyboard focus | NFR-ACC-02, WCAG 2.4.7 | At 1280 px, Tab pressed up to 60 times from the top of each page; for each control reached, whether an outline or ring is drawn. A ring counts only when one of its shadow layers has a visible colour and a size above 0 (Tailwind always adds transparent 0 px layers). The final runs (section 5) use this stricter rule. |
| Booking pages | NFR-RESP-01, NFR-ACC-01 | The booking summary and confirmation pages send the user to Find a doctor unless a time has been chosen, so the page list cannot open them. A separate run books for real and, on the real summary (before and after reserving) and the real confirmation page, does the width check at all 7 widths, the phone device-mode check, axe and the tap-target check. |
| Header menu | NFR-RESP-01, NFR-RESP-02, NFR-ACC-02 | For a visitor, patient, doctor, receptionist and administrator (2 or 3 pages each) at 360, 390, 768, 1024 and 1366 px, one browser and one user at a time: page width; under 768 px the ☰ button is shown, opens the menu, every item is inside the screen, Escape closes it and returns the focus; the height of the button and of every menu item; from 768 px the menu is in the bar and on how many lines; how many links are marked as the current page. |
| Keyboard-only booking | NFR-ACC-02 | A patient logs in, searches, opens a doctor, picks a time, fills in the booking summary, reserves and confirms, using only Tab, Enter, Space and typing. At 1280 px and at 390 px. Passes when the confirmation page shows and the appointment is saved as Confirmed. |

Tools: Selenium WebDriver 4 (headless) with the CC-59 test-data helpers. The measuring scripts are kept outside the repository. Window size set with DevTools emulation (height 800, scale 1, desktop mode, except in device mode). Laptop: Windows 11 Pro.

| Browser | Version | Driver |
| --- | --- | --- |
| Google Chrome | 158.0.8127.37 | chromedriver 158.0.8127.88 |
| Microsoft Edge | 158.0.4370.45 | msedgedriver 158.0.4370.45 |
| Mozilla Firefox | - | **NOT RUN** (not installed on the test laptop) |

Widths before: 360, 390, 768, 1024, 1280, 1366 and 1920 px (360, 768, 1280 and 1920 are the plan's widths, NFR-RESP-01; 390 is a common phone; 1024 and 1366 are common tablets and laptops). Widths after: 360, 390, 768, 1024 and 1366 px; 1280 and 1920 were not measured again (section 7).

Pages: 52 before; 53 after, because the doctor's My availability page (CC-107) was added. Visitor 11, patient 13, receptionist 7, administrator 19, doctor 2 before and 3 after. Each user group has its own fresh browser and logs in through the real login page; one user group runs at a time.

## 2. Summary

| | Before (`develop` `22494dd`) | After (check copy, section 5) |
| --- | --- | --- |
| Pages too wide | 580 of 1352 measurements (4 runs, 7 widths) | 0 of 530 measurements (53 pages, 5 widths, Chrome and Edge) |
| Header menu check | not measured | 55 of 55 checks pass in Chrome and in Edge |
| axe WCAG 2.1 A/AA violations | 1 rule on 1 page, both browsers | none, 53 pages at 360 and 1280 px, both browsers |
| Controls under 44 px at 360 px (not inline links, not chart bars) | Chrome 674 of 1198, Edge 712 of 1236 | Chrome 0 of 909, Edge 0 of 949 |
| Focus not visible | Report chart bars | None found, except where the check cannot read the focus: date and time fields and the report chart bars (section 5) |
| Keyboard-only booking | 1280 px: passes in Chrome and Edge. 390 px: not completed (the script did not yet open the "Filters" button) | Passes at 1280 and 390 px in Chrome and Edge |
| Phone device mode | not measured | **NOT RUN** on the final code (section 7) |

## 3. Problems found and what was done

| # | Problem | Where | Severity | Fix | Result after |
| --- | --- | --- | --- | --- | --- |
| R-01 | The header menu is one row that cannot wrap, so the whole page becomes wider than the window. Visitors 437 px; logged in 777 px (doctor) to about 980 px (receptionist). The style guide (section 4, "Screen sizes") asks for the menu to fold behind a ☰ button on phones | **Every page.** Visitors at 360 and 390; logged in at 360, 390 and 768 | Medium (NFR-RESP-01 is a Must; pages still work by scrolling sideways) | `Header.jsx`: under 768 px the menu folds behind a ☰ button (`aria-label="Open menu"`, `aria-expanded`); it opens as a full-width list, and Escape or opening a page closes it. From 768 px the menu stays in the bar and wraps onto a second row. The button and every menu item are 44 px tall on phones, and the doctor's "My appointments" is no longer marked as the current page on My availability. 7 unit tests (`Header.test.jsx`). **Merged** in PR #106 (Bug CC-116) | Fits; header check 55 of 55 per browser (section 5) |
| R-02 | Clinics table wider than the window | `/admin/clinics` (`ClinicsPage.jsx`), 768 px | Low | **Not in this branch.** Left to CC-117 (Ruksha), which covers both clinic pages | **Known, open (CC-117)** |
| R-03 | Opening-hours box wider than the window (a `fieldset` is never narrower than its content by default) | Clinic form, 360 px | Low | **Not in this branch.** Left to CC-117 (Ruksha) | **Known, open (CC-117)** |
| A-01 | Wide report tables scroll, but a keyboard user cannot reach them (axe `scrollable-region-focusable`, serious) | `/admin/reports`, 360 px | Medium (WCAG 2.1.1) | Each table box can take focus (`tabIndex=0`) and is named after its table (`role="region"`) | axe: no violations |
| A-02 | Chart bars take keyboard focus but show no outline (`outline-none`); only the colour changes slightly | `/admin/reports` (`TrendChart.jsx`) | Medium (WCAG 2.4.7) | A dark ring is drawn just outside the focused bar, with a white gap | Ring visible (screenshot) |
| A-03 | Most controls are under 44 px tall on phones: buttons 30 to 40 px, inputs and selects 41 to 42 px, button-like links 28 to 30 px, checkboxes 13 px, stand-alone text links 19 px | All pages | Low (NFR-RESP-02 is a Should) | On screens under 768 px only (`index.css`): buttons, inputs, selects and button-like links at least 44 px; labels round checkboxes 44 px; checkboxes 24 px; stand-alone text links 44 px tall (class `max-md:min-h-11`). Desktop sizes unchanged. The clinic pages' own classes are left to CC-117 | 0 controls under 44 px (section 5) |
| A-04 | Focus is visible, but not as the style guide says (section 7: "a 2 px brand-coloured ring"). Most controls show the browser's thin default outline; only the search buttons had the brand ring | All pages | Low (WCAG 2.4.7 is met; style guide not followed) | `index.css`: every control shows a 2 px brand-coloured outline 2 px outside it when it has keyboard focus (`:focus-visible`), white on the brand-coloured header. Contrast 5.5:1 on the page and 5.8:1 on the header (WCAG 1.4.11 needs 3:1). A mouse click shows no ring | Ring found on every tab stop the check can read (section 5) |

## 4. Results by page and width (before)

Each cell is the page's `scrollWidth` in pixels. **ok** = fits; a **bold number** = wider than the window. When runs differ, each run is shown in order (Chrome 1 / Chrome 2 / Edge 1 / Edge 2); the logged-in header's width depends on the user's name ("Hi, ..."). 1280 px was measured in one extra run per browser.

| User | Page | 360 px | 390 px | 768 px | 1024 px | 1280 px | 1366 px | 1920 px |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| visitor | `/` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/register` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/doctors` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/doctors/:id` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/login` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/verify-email` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/forgot-password` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/reset-password` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/setup-account` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/help` | **437** | **437** | ok | ok | ok | ok | ok |
| visitor | `/no-such-page` | **437** | **437** | ok | ok | ok | ok | ok |
| patient | `/dashboard` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/appointments` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/appointments/:id` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/appointments/:id/reschedule` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/booking/summary` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/booking/confirmation` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/notifications` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/support` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/support/new` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/support/:id` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/profile` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/account` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| patient | `/change-password` | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | **930** / **942** / **944** / **942** | ok | ok | ok | ok |
| receptionist | `/reception` | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | ok | ok | ok | ok |
| receptionist | `/reception/patients` | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | ok | ok | ok | ok |
| receptionist | `/reception/book/:id` | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | ok | ok | ok | ok |
| receptionist | `/reception/appointments/:id` | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | ok | ok | ok | ok |
| receptionist | `/reception/schedules` | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | ok | ok | ok | ok |
| receptionist | `/staff/support` | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | ok | ok | ok | ok |
| receptionist | `/staff/support/:id` | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | **980** / **987** / **988** / **987** | ok | ok | ok | ok |
| administrator | `/admin` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/audit-log` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/reports` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/users` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/users/new` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/users/:id` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/security` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/doctors` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/doctors/new` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/doctors/:id` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/doctors/:id/schedule` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/lists` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/closure-requests` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/services` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/services/new` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/services/:id` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/clinics` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/clinics/new` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| administrator | `/admin/clinics/:id` | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | **821** / **824** / **827** / **824** | ok | ok | ok | ok |
| doctor | `/doctor` | **777** / **789** / **788** / **796** | **777** / **789** / **788** / **796** | **777** / **789** / **788** / **796** | ok | ok | ok | ok |
| doctor | `/doctor/appointments/:id` | **777** / **789** / **788** / **796** | **777** / **789** / **788** / **796** | **777** / **789** / **788** / **796** | ok | ok | ok | ok |

## 5. Results

**Code measured (1 Dec 2026, 17:36 to 18:14 UTC).** A local check copy, not `develop`: `develop` `826a9c6` plus the app code of this branch (`5881521`) plus a fix for `ClinicsPage.jsx` and `ClinicFormPage.jsx` that is **not** in this branch (it belongs to CC-117). Apart from those two files, the copy's `client` and `server` code is the same as this branch. **The results for `/admin/clinics`, `/admin/clinics/new` and `/admin/clinics/:id` therefore do not apply to this branch.** The header check ran on the header-fix branch `b23a2bc` (merged as PR #106). Chrome 158.0.8127.37 and Edge 158.0.4370.45; one browser and one user group at a time.

**Header menu** (`b23a2bc`): 5 users (visitor, patient, doctor, receptionist, administrator), 11 pages, 5 widths: **55 of 55 checks pass in Chrome and 55 of 55 in Edge.** No page is wider than the window. Under 768 px the menu is folded behind the ☰ button; the button opens it, every item is inside the screen, and Escape closes it and puts the focus back on the button. The button and every menu item are 44 px tall. From 768 px the menu is in the bar on 1 or 2 lines (header 60 to 136 px tall). Exactly one link is marked as the current page on every page checked, including the doctor's My availability page.

**Width:** 0 of 530 measurements too wide (53 pages, 5 widths, Chrome and Edge). "ok" = fits in both browsers.

| User | Page | 360 px | 390 px | 768 px | 1024 px | 1366 px |
| --- | --- | --- | --- | --- | --- | --- |
| visitor | `/` | ok | ok | ok | ok | ok |
| visitor | `/register` | ok | ok | ok | ok | ok |
| visitor | `/doctors` | ok | ok | ok | ok | ok |
| visitor | `/doctors/:id` | ok | ok | ok | ok | ok |
| visitor | `/login` | ok | ok | ok | ok | ok |
| visitor | `/verify-email` | ok | ok | ok | ok | ok |
| visitor | `/forgot-password` | ok | ok | ok | ok | ok |
| visitor | `/reset-password` | ok | ok | ok | ok | ok |
| visitor | `/setup-account` | ok | ok | ok | ok | ok |
| visitor | `/help` | ok | ok | ok | ok | ok |
| visitor | `/no-such-page` | ok | ok | ok | ok | ok |
| patient | `/dashboard` | ok | ok | ok | ok | ok |
| patient | `/appointments` | ok | ok | ok | ok | ok |
| patient | `/appointments/:id` | ok | ok | ok | ok | ok |
| patient | `/appointments/:id/reschedule` | ok | ok | ok | ok | ok |
| patient | `/booking/summary` (redirects to `/doctors`, see below) | ok | ok | ok | ok | ok |
| patient | `/booking/confirmation` (redirects to `/doctors`, see below) | ok | ok | ok | ok | ok |
| patient | `/notifications` | ok | ok | ok | ok | ok |
| patient | `/support` | ok | ok | ok | ok | ok |
| patient | `/support/new` | ok | ok | ok | ok | ok |
| patient | `/support/:id` | ok | ok | ok | ok | ok |
| patient | `/profile` | ok | ok | ok | ok | ok |
| patient | `/account` | ok | ok | ok | ok | ok |
| patient | `/change-password` | ok | ok | ok | ok | ok |
| receptionist | `/reception` | ok | ok | ok | ok | ok |
| receptionist | `/reception/patients` | ok | ok | ok | ok | ok |
| receptionist | `/reception/book/:id` | ok | ok | ok | ok | ok |
| receptionist | `/reception/appointments/:id` | ok | ok | ok | ok | ok |
| receptionist | `/reception/schedules` | ok | ok | ok | ok | ok |
| receptionist | `/staff/support` | ok | ok | ok | ok | ok |
| receptionist | `/staff/support/:id` | ok | ok | ok | ok | ok |
| administrator | `/admin` | ok | ok | ok | ok | ok |
| administrator | `/admin/audit-log` | ok | ok | ok | ok | ok |
| administrator | `/admin/reports` | ok | ok | ok | ok | ok |
| administrator | `/admin/users` | ok | ok | ok | ok | ok |
| administrator | `/admin/users/new` | ok | ok | ok | ok | ok |
| administrator | `/admin/users/:id` | ok | ok | ok | ok | ok |
| administrator | `/admin/security` | ok | ok | ok | ok | ok |
| administrator | `/admin/doctors` | ok | ok | ok | ok | ok |
| administrator | `/admin/doctors/new` | ok | ok | ok | ok | ok |
| administrator | `/admin/doctors/:id` | ok | ok | ok | ok | ok |
| administrator | `/admin/doctors/:id/schedule` | ok | ok | ok | ok | ok |
| administrator | `/admin/lists` | ok | ok | ok | ok | ok |
| administrator | `/admin/closure-requests` | ok | ok | ok | ok | ok |
| administrator | `/admin/services` | ok | ok | ok | ok | ok |
| administrator | `/admin/services/new` | ok | ok | ok | ok | ok |
| administrator | `/admin/services/:id` | ok | ok | ok | ok | ok |
| administrator | `/admin/clinics` | ok | ok | ok | ok | ok |
| administrator | `/admin/clinics/new` | ok | ok | ok | ok | ok |
| administrator | `/admin/clinics/:id` | ok | ok | ok | ok | ok |
| doctor | `/doctor` | ok | ok | ok | ok | ok |
| doctor | `/doctor/appointments/:id` | ok | ok | ok | ok | ok |
| doctor | `/doctor/availability` | ok | ok | ok | ok | ok |

`/booking/summary` and `/booking/confirmation` send the user to Find a doctor when no time has been chosen, so these two rows measure `/doctors`. The run that books for real and measures the real summary and confirmation pages was **NOT RUN** on the final code (section 7).

**axe (WCAG 2.0 and 2.1 A/AA), 53 pages at 360 and 1280 px:** no violations in Chrome or Edge.

**Tap targets at 360 px:** 0 of 909 controls under 44 px in Chrome, 0 of 949 in Edge. Inline links are left out (WCAG 2.5.5 exception), a checkbox counts by its label (all labels are 44 px tall), and the 30 report chart bars (21 px wide) are counted apart.

**Keyboard focus at 1280 px:** Chrome 1242 and Edge 1214 tab stops. Every tab stop the check can read shows an outline or ring. The check cannot read two kinds: date and time fields (Chrome 28, Edge 30; the browser draws the focus inside the field, and 10 of Chrome's and 12 of Edge's are the clinic form's time fields) and the 30 report chart bars (the ring is a separate SVG shape). The screenshots below show how these two look; they were taken on an earlier version of this branch, before the 2 px focus ring, and were not taken again.

| | |
| --- | --- |
| Date field with focus (earlier version) | ![Date field with focus](responsive-accessibility/focus-date-field.png) |
| Chart bar with focus, before the fix (only a slightly darker colour) | ![Chart before](responsive-accessibility/chart-focus-before.png) |
| Chart bar with focus, after the fix (dark ring with a white gap; earlier version) | ![Chart after](responsive-accessibility/chart-focus-after.png) |

**Keyboard-only booking:** passes at 1280 and 390 px in Chrome and in Edge. Each time the confirmation page showed and the appointment was saved as Confirmed (42 to 53 Tab presses). On phones the search filters open with the "Filters" button.

**Known, not fixed here:**

| Ticket | Problem | Status |
| --- | --- | --- |
| CC-117 (Ruksha) | The clinics list is wider than the window at 768 px and the clinic form at 360 px (R-02, R-03) | Open; not in this branch |
| CC-112 (Nandun) | The audit log shows "Patient #results=20" for a reception patient search (found in the PR #93 review, not by this check) | Fixed by PR #104, merged into `develop` after these measurements were made, so not in the code measured |

**Checks on this branch:** see the pull request.

## 6. Manual checks

These need a person. Hirunie's own results only; nothing is filled in for her.

| Check | Result |
| --- | --- |
| Look at the main pages on a real Android phone in Chrome | TO FILL |
| Look at the main pages on an iPhone in Safari | TO FILL (or NOT RUN if no iPhone is available) |
| Book an appointment on a phone by touch | TO FILL |
| Read the pages with a screen reader (Windows Narrator or NVDA) | TO FILL |
| Text still readable when zoomed to 200% (WCAG 1.4.4) | TO FILL |

## 7. NOT RUN and limits

| Check | Requirement | Why not |
| --- | --- | --- |
| Firefox | NFR-RESP-03 | Not installed on the test laptop. Installing it needs the team's agreement. |
| Chrome on a real Android phone, Safari on a real iPhone | NFR-RESP-03 | Needs a physical phone. Device mode (section 1) stands in, as the plan allows, but it uses Chrome's engine, not Safari's. |
| The previous version of each browser | NFR-RESP-03 | Only one version of each was installed. |
| Lighthouse score | NFR-ACC-01 | Not installed; axe-core (the same rule engine Lighthouse uses for accessibility) was run instead. |
| Phone device mode (iPhone and Android size) on the final code | NFR-RESP-03 | Run only on an earlier version of the fixes; not repeated, to save time and memory on the test laptop. |
| Real booking summary and confirmation pages on the final code | NFR-RESP-01, NFR-ACC-01 | Not repeated on the final code (see Width in section 5). |
| 1280 and 1920 px on the final code | NFR-RESP-01 | The final width runs used 360, 390, 768, 1024 and 1366 px. |
| Screen reader, 200% zoom | NFR-ACC-01 | Needs a person (section 6). |

Other limits:

- The width check shows sideways scrolling only. Overlapping or cut-off content needs a person (section 6).
- axe finds only part of all WCAG problems; the rest need a person (section 6).
- The keyboard focus check reads the CSS outline and ring. Date and time fields draw their focus inside the field, and the chart bars draw it as a separate shape, so the check cannot see them (section 5).
- One earlier Edge run lost its browser connection while other tests were running on the same laptop, and one run started before the app was ready. In the header check, one repeat run reached the account-setup rate limit (10 links per 15 minutes per address); the app was restarted and the batches repeated. All these were repeated; their output is kept with the ticket and not counted.

## 8. Raw data

- `docs/testing/responsive-results-raw.csv`: every width measurement, before (`develop` `22494dd`, 1352 rows) and after (the final check copy, 530 rows): code, run, browser and version, user, page, the page it landed on, width, `innerWidth`, `scrollWidth`, `scrollWidth` without the header, result, widest element. Rows from the earlier, unfinished version of the fixes are left out.

## 9. Repeat checks after the CC-132 restyle (7 December 2026)

CC-132 (PR #128) restyled the public pages and added About, Privacy policy, Terms of use and Accessibility. The width, tap-target and keyboard-focus checks of section 1 were run again on the PR branch for the visitor pages, with the same rules: `/`, `/about`, `/privacy`, `/terms`, `/accessibility`, `/doctors`, `/login`, `/register`, `/help` and a missing page (404). Widths 360, 390, 768, 1024, 1280, 1366 and 1920 px: 70 measurements per browser. Chrome 158 and Edge 158 sized with DevTools emulation; Firefox (now installed) sized by its window, because Firefox has no DevTools emulation.

| Check | Chrome | Edge | Firefox |
| --- | --- | --- | --- |
| Pages too wide (sideways scroll) | 0 of 70 | 0 of 70 | 0 of 70 |
| Tap targets under 44 px at 360 px | 0 | 0 | 0 |
| Controls with no visible focus ring at 1280 px | 2 (date fields, see below) | 2 (date fields) | not valid, see below |

**Problems found and fixed before the PR was opened:**

| ID | Problem | Page | Fix |
| --- | --- | --- | --- |
| A-132-1 | The home page's doctor-name search box showed no focus ring (its outline was removed) | `/`, 1280 px | Keyboard focus now draws a 2 px brand-colour outline around the box |
| A-132-2 | The new "Read the full privacy policy" link was 39 px tall | `/register`, 360 px | The link is now 44 px tall |

**Not counted:**

- **Date fields on Find a doctor** (`availableFrom`, `availableTo`): Chrome and Edge put the focus on the day, month or year part inside the field and highlight it, so the field itself reports no outline. These fields were not changed by CC-132; a person should check that the highlighted part is clearly visible (section 6).
- **Focus rings in Firefox:** the measurement reported no ring for every control on every page, including header links that did not change, so the measuring method does not work in Firefox and these results are left out. Firefox focus must be checked by a person.
- **axe-core** was not run again: it needs a downloaded copy (section 1), which was not available on 7 December.
