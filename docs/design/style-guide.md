# ChronoCare UI Style Guide

| Item | Value |
| --- | --- |
| Jira ticket | CC-77 UI style guide and design templates |
| Owner | Ruksha |
| Reviewer | Hiruni |
| Requirements covered | CC-10 NFR-USE-02, 03, 04, 05; NFR-RESP-01, 02; NFR-ACC-01, 02, 03; CC-3 FR-STAT-01 |
| Templates | `docs/design/templates/wireframe-template.drawio`, `docs/design/templates/use-case-narrative-template.md` |

## 1. Purpose

Every screen in ChronoCare must use the same layout, colours, buttons and wording for the same actions (CC-10 NFR-USE-04). This guide is the single source for those rules. All wireframes (CC-74, CC-76, CC-28, CC-29, CC-81) and the React front end follow it. Design reviews check screens against this guide.

## 2. Colours

The brand colours are the ones already used in the front end (`client/src/index.css`), so the scaffold does not need to change.

| Name | Hex | Tailwind class | Used for |
| --- | --- | --- | --- |
| Brand | `#0F6E8C` | `brand-600` | Header bar, primary buttons, links |
| Brand dark | `#0B5770` | `brand-700` | Hover and active state of brand items |
| Brand light | `#E7F3F7` | `brand-50` (add to `@theme` in `index.css` when first used) | Selected time slot, highlighted panels |
| Text | `#0F172A` | `slate-900` | Normal text and headings |
| Muted text | `#475569` | `slate-600` | Hints, labels under values, footer |
| Border | `#CBD5E1` | `slate-300` | Input borders, card borders, dividers |
| Page background | `#F8FAFC` | `slate-50` | Behind all content |
| Surface | `#FFFFFF` | `white` | Cards, forms, modals |
| Error | `#B91C1C` | `red-700` | Error messages, Danger button |
| Error background | `#FEF2F2` | `red-50` | Error banner |
| Success | `#15803D` | `green-700` | Success messages |
| Success background | `#F0FDF4` | `green-50` | Success banner |
| Brand pale (CC-120) | `#CDE6EE` | `brand-100` | Borders of brand panels, icon circles |
| Brand deep (CC-120) | `#083F51` | `brand-900` | The dark end of the home page hero |

### 2.1 Logo (CC-120)

The ChronoCare logo is a clock face (appointments) with a medical cross badge, drawn as SVG code in `client/src/components/ui/Logo.jsx`. It is original: no real hospital's or app's logo was copied.

| Where | Version |
| --- | --- |
| Header (brand background) | White mark and word (`tone="light"`), 30 px |
| Footer, home page (white or light background) | Brand mark, dark word (`tone="brand"`) |
| Browser tab (favicon) | `client/public/favicon.svg`: white mark on a brand rounded square |

The mark is decorative (`aria-hidden`); the word "ChronoCare" next to it is the link's accessible name. Never stretch the mark, change its colours, or use it without the word except as the favicon.

### Contrast check (CC-10 NFR-ACC-03: at least 4.5:1)

Checked with the WebAIM contrast checker formula (WCAG 2.1).

| Text | Background | Ratio | Pass |
| --- | --- | --- | --- |
| White | Brand `#0F6E8C` | 5.79:1 | ✅ |
| White | Brand dark `#0B5770` | 8.04:1 | ✅ |
| Brand `#0F6E8C` (link) | White | 5.79:1 | ✅ |
| Text `#0F172A` | Page background `#F8FAFC` | 17.06:1 | ✅ |
| Muted text `#475569` | White | 7.58:1 | ✅ |
| Error `#B91C1C` | White | 6.47:1 | ✅ |
| White | Error `#B91C1C` (Danger button) | 6.47:1 | ✅ |
| Success `#15803D` | White | 5.02:1 | ✅ |
| White | Brand deep `#083F51` (CC-120) | 11.41:1 | ✅ |
| Brand dark `#0B5770` | Brand light `#E7F3F7` (CC-120) | 7.11:1 | ✅ |
| Brand dark `#0B5770` | Brand pale `#CDE6EE` (CC-120) | 6.18:1 | ✅ |
| Brand dark `#0B5770` (secondary button text) | White (CC-120) | 8.04:1 | ✅ |

**Rule:** never use a colour that is not in this table. Never use colour alone to show meaning: errors also have an icon and text, statuses also have the word.

## 3. Typography

| Style | Size / weight | Tailwind | Used for |
| --- | --- | --- | --- |
| Page title (H1) | 24 px on phones, 30 px from 640 px, bold (CC-120) | `text-2xl sm:text-3xl font-bold tracking-tight` | One per page, e.g. "Book an appointment" |
| Section title (H2) | 20 px, semibold | `text-xl font-semibold` | Sections inside a page |
| Card title (H3) | 18 px, semibold | `text-lg font-semibold` | Doctor name on a card |
| Body | 16 px, normal | `text-base` | All normal text, inputs, buttons |
| Small | 14 px, normal | `text-sm` | Hints, footer, table details |

- **Font:** the system sans-serif font (Tailwind default `font-sans`: Segoe UI on Windows, Roboto on Android, San Francisco on iPhone). No font download, so pages load faster.
- Body text is never smaller than 14 px. Line height 1.5.
- Sentence case everywhere: "Book appointment", not "BOOK APPOINTMENT" or "Book Appointment".

## 4. Spacing and layout

- **Spacing scale:** 4, 8, 12, 16, 24, 32 px (Tailwind `1, 2, 3, 4, 6, 8`). Use only these.
- **Page frame:** header at the top, content in the middle, footer at the bottom (same as `Layout.jsx`). Content is centred with a maximum width of 1152 px (`max-w-6xl`) and 16 px side padding.
- **Cards:** white, 1 px border `#CBD5E1`, 8 px rounded corners (`rounded-lg`), 16 px padding.

### Screen sizes (CC-10 NFR-RESP-01)

Every screen must work from 360 px to 1920 px wide with no sideways scrolling. The layout changes at these sizes (wireframes are drawn for mobile and desktop, see section 8):

| Size | Width | Tailwind prefix | Layout |
| --- | --- | --- | --- |
| Mobile | 360 px | (none, mobile first) | One column. Menu collapses into a ☰ button. Buttons full width. |
| Tablet | 768 px | `md:` | Two columns where useful (e.g. doctor list). Menu shown in the header. |
| Desktop | 1280 px | `xl:` | Up to three columns. Content stays inside 1152 px. |

Screens are also checked at 1920 px, where the content stays centred.

## 5. Components

### 5.1 Buttons

| Type | Look | When to use | Example |
| --- | --- | --- | --- |
| Primary | Brand background, white text | The main action on a page. **Only one per screen.** | Book appointment, Log in, Save |
| Secondary | White background, brand border and text | Other actions | Back, Reschedule, View details |
| Danger | Error red background, white text | Actions that remove or cancel something. Always asks for confirmation first. | Cancel appointment, Close account, Deactivate doctor |
| Disabled | Grey background `#E2E8F0`, grey text, no pointer | Action not allowed right now. Show the reason next to it. | Cancel (inside the 2-hour limit, CC-3 FR-RSC-06) |

- Size: at least **44 × 44 px** (CC-10 NFR-RESP-02), 16 px text, 8 px rounded corners.
- On mobile, primary buttons are full width.
- Button text is a verb that says what happens: "Book appointment", not "OK" or "Submit".
- While a request is running, the button shows "Booking…" and is disabled, so it cannot be clicked twice.

### 5.2 Form fields

```
Email address                        ← label above the field (always visible)
┌──────────────────────────────┐
│ nimal@example.com            │     ← 44 px high, 1 px border #CBD5E1
└──────────────────────────────┘
⚠ Enter an email like name@example.com   ← error under the field, red #B91C1C
```

- Every input has a visible label above it. Placeholders are only examples, never the label.
- Required fields are marked "(required)" after the label.
- Error messages appear **under the field they belong to**, in plain language, and say how to fix the problem (CC-10 NFR-USE-02). The field border turns red.
- When a form with errors is submitted, a red banner at the top says "Please fix the 2 errors below" and focus moves to the first error.
- Password fields have a "Show" button.

### 5.3 Messages (CC-10 NFR-USE-03)

Every action that changes data shows a message.

| Type | Look | Example |
| --- | --- | --- |
| Success | Green banner, ✓ icon | "Appointment booked. Your reference number is shown below." |
| Error | Red banner, ⚠ icon | "This slot is no longer free. Please choose another time." |
| Info | Brand-light banner, ℹ icon | "You can change this appointment up to 2 hours before it starts." |

Error messages say **what went wrong and what to do next**. They never show technical text such as "500 Internal Server Error".

### 5.4 Appointment status badges (CC-3 FR-STAT-01)

The five statuses always use these exact words and colours, on every screen (patient dashboard, doctor schedule, reception, admin).

| Status | Text colour | Background | Contrast | Meaning (CC-3) |
| --- | --- | --- | --- | --- |
| Pending | `#92400E` | `#FEF3C7` (amber) | 6.37:1 | Patient is still completing the booking; slot held up to 10 minutes (FR-STAT-02) |
| Confirmed | `#166534` | `#DCFCE7` (green) | 6.49:1 | Booking is complete (FR-STAT-03) |
| Rescheduled | `#1E40AF` | `#DBEAFE` (blue) | 7.15:1 | Moved to a new time and still going ahead (FR-STAT-03) |
| Cancelled | `#991B1B` | `#FEE2E2` (red) | 6.80:1 | Cancelled by patient, doctor, receptionist or admin (FR-STAT-04) |
| Completed | `#334155` | `#E2E8F0` (grey) | 8.40:1 | Consultation has taken place (FR-STAT-05) |

Badge style: rounded pill, 14 px semibold text, 4 px × 12 px padding. The word is always shown, never colour only.

### 5.5 Other elements

- **Links:** brand colour, underlined.
- **Tables** (doctor schedule, admin lists): header row bold on `#F8FAFC`; on mobile each row becomes a card.
- **Time slots:** buttons in a grid; free = white with brand border; selected = brand-light background with brand border; taken = not shown.
- **Confirm dialog** (before every Danger action): title, one sentence saying what will happen, Danger button on the right, "Keep appointment" secondary button on the left.

### 5.6 Shared page pieces (CC-120)

**Look and feel (CC-120).** The ChronoCare look is the team's own design. It was inspired by current healthcare platform designs (calm colours, soft cards, lots of white space); no design, image or icon was copied. Every icon and illustration is drawn as SVG code in `client/src/components/ui/`.

| Rule | Value | Tailwind |
| --- | --- | --- |
| Card corners | 16 px | `rounded-2xl` (cards, panels, empty states, dashboard hero); buttons and fields keep 8 px `rounded-lg`; badges are pills `rounded-full` |
| Card shadow | Two soft layers: `0 1px 2px` at 4 % and `0 6px 20px` at 6 % of `#0F172A` | `shadow-card` (defined as `--shadow-card` in `index.css`) |
| Card padding | 20 px | `p-5` |
| Space between sections | 24 to 40 px | `space-y-6` to `space-y-10`, `mt-6` |
| Page title (H1) | 24 px on phones, 30 px from 640 px, bold, slightly tight letter spacing | `text-2xl sm:text-3xl font-bold tracking-tight` |
| Status badges | Same pill everywhere: appointment (5.4), account and support statuses | `inline-block rounded-full px-3 py-1 text-sm font-semibold` |


Use these instead of writing the classes again on each page. Each one only changes how a page looks. Since CC-120 the pages use them: primary and secondary buttons, form fields, cards and the red and green message boxes (`rounded-lg`, a 1 px `red-200` or `green-200` border on `red-50` or `green-50`; red-800 on red-50 is 7.60:1). Every page title is 24 px (section 3). Links use brand dark `#0B5770` (8.04:1).

| Piece | Where | Look |
| --- | --- | --- |
| Page title area | `PageHeader` in `components/ui/PageStates.jsx` | The page's one H1 (24 px bold), an optional muted line under it, and optional actions on the right (under the title on phones) |
| Card | `.cc-card` class, or `Card` | White, 1 px `slate-200` border, 12 px rounded corners, soft shadow, 20 px padding |
| Primary button | `.btn-primary` | Brand background, white semibold text, 8 px corners; hover brand dark |
| Secondary button | `.btn-secondary` | White background, brand border, brand-dark text (8.04:1); hover brand light |
| Danger button | `.btn-danger` | Error red background, white text; hover `red-800` (8.31:1) |
| Form field | `.cc-input` | Full width, 1 px `slate-300` border, 8 px corners; 44 px tall on phones (section 7) |
| Table | `.cc-table` | Header row semibold on `slate-50`, thin row dividers; wide tables scroll inside their own box |
| Empty state | `EmptyState` | Dashed border box, an icon in a brand-light circle, one helpful line, an optional next step |
| Loading state | `LoadingState` | Brand spinner (still when the user asks for less motion) and a line of text, `role="status"` |
| Error state | `ErrorState` | Red-50 box with a red-200 border, ⚠ icon and the message, `role="alert"` |
| Icons | `components/ui/Icons.jsx` | 24 px line icons drawn as SVG code, in the text colour, always next to text that says the same (decorative, `aria-hidden`) |
| Footer | `components/Footer.jsx` | Logo, the clinic network line, a Help link and the copyright line, muted text 7.58:1 |
| Home hero (CC-120) | `pages/HomePage.jsx`, class `on-brand` | Brand to brand-deep gradient, white text (5.79:1 to 11.41:1), white logo mark; inside `.on-brand` the focus ring is white |
| Big link (CC-120) | `BigLink` in `pages/HomePage.jsx` | A whole-card link: icon in a brand-light circle, brand-dark title, one muted line; hover brand border and brand-light background |
| Step card (CC-120) | Home page "How booking works" | `.cc-card` with a numbered step, a white icon in a brand circle, title and one line |
| Welcome line (CC-120) | `WelcomeLine` in `components/ui/Dashboard.jsx` | Under each dashboard's H1: "Signed in as <name> · <role>" with a person icon, muted text 7.58:1 |
| Dashboard hero (CC-120) | `DashboardHero` in `components/ui/Dashboard.jsx` | Brand-light panel with a brand-pale border, the page's H1, the welcome line and the dashboard illustration (`Illustration.jsx`, decorative, hidden under 640 px). Patient, doctor, reception and admin dashboards |
| Next appointment (CC-120) | Patient dashboard | A card with a white calendar icon in a brand circle, the date and time, doctor and clinic, the status badge and an "Open this appointment" button |
| Doctor card (CC-120) | `components/DoctorCard.jsx` | Initials badge, name, specialisation in brand dark, then icon lines for clinic, consultation types, fee and next free time |
| Number cards (CC-120) | `StatCards` in `components/ui/Dashboard.jsx` | A named `<dl>`: white cards with a 4 px brand left edge, a muted label and a 24 px bold number, an optional link under it. Patient, doctor, reception and admin dashboards |
| Admin links (CC-120) | `pages/AdminPage.jsx` | The admin features as a grid of icon cards (icon in a brand-light rounded square, title, one line), instead of nine primary buttons (section 5.1: one primary per screen) |

## 6. Wording (CC-10 NFR-USE-05)

| Item | Rule | Example |
| --- | --- | --- |
| Language | English, plain and short | "Choose a time", not "Select temporal slot" |
| Dates | DD/MM/YYYY | 12/11/2026 |
| Times | 12-hour with am/pm | 4:30 pm |
| Fees | LKR with thousands separator | LKR 2,500.00 |
| Same action, same word | Use these words everywhere | Book appointment, Reschedule, Cancel appointment, Log in, Log out, Register |
| User names | Use the person's role name from CC-8 | Patient, Doctor, Receptionist, Administrator |

## 7. Accessibility rules (CC-10 NFR-ACC-01, 02, 03)

1. Target WCAG 2.1 level AA. Each screen is checked with Lighthouse or axe before its PR is merged.
2. **Keyboard:** everything works with Tab, Shift+Tab, Enter and Space. Focus is always visible as a 2 px brand-coloured ring (`focus-visible:ring-2 ring-brand-600`). Never remove the focus outline.
3. **Contrast:** text at least 4.5:1 with its background (section 2 table).
4. **Text alternatives:** every image and icon has alt text. Icons that are only decoration have empty alt text. Icon-only buttons (e.g. ☰) have an `aria-label` ("Open menu").
5. **Headings** follow order H1 → H2 → H3, one H1 per page.
6. **Tap targets** are at least 44 × 44 px (NFR-RESP-02).
7. Disabled buttons are the only elements allowed below 4.5:1, which WCAG permits for inactive controls. They always have a text reason next to them.

## 8. Wireframe fidelity levels

**Every screen is drawn at all three levels, and the three versions show the same screen with the same layout.** Only the amount of detail changes. In the template, each screen has one draw.io page with the three levels side by side (Low | Mid | High), for mobile and desktop. The "Example – Log in" page shows a finished screen.

| | Low fidelity | Mid fidelity | High fidelity |
| --- | --- | --- | --- |
| Purpose | Agree the layout and the flow between screens | Agree the content: labels, fields, buttons, messages | Show the final look before coding |
| Look | Hand-drawn sketch style, black and white. Boxes, [X] for images, ~~~ for text | Clean grey boxes, real words and example data, no colour | Real colours, fonts, badges and messages from sections 2 to 5 of this guide |
| Sizes | Mobile 360 + Desktop 1280 | Mobile 360 + Desktop 1280 | Mobile 360 + Desktop 1280 |
| Screens | Every screen | Every screen | Every screen |
| Parts to use | Low – Components | Mid – Components | High – Components (or design in Figma and paste the export into the High column) |

**How the levels are made:** draw the Low column first. Copy it into the Mid column and replace the sketches with real words. Copy Mid into the High column and apply the colours. This keeps the layout identical across the three levels.

**Files:** wireframes go in `docs/design/wireframes/<feature>/`: the `.drawio` source plus one PNG per screen page (showing all three levels for mobile and desktop), named after the screen, e.g. `log-in.png`. The tablet size (768 px) is checked when the screen is built (NFR-RESP-01) and is not drawn.

## 9. How to use this guide

1. **Wireframes:** copy `templates/wireframe-template.drawio` (its "Read me" page explains the steps). Keep the header, menu and footer, draw only the content area, and work low → mid → high (section 8).
2. **Use case narratives:** copy `templates/use-case-narrative-template.md`. Use the use case names and IDs from the CC-13 diagram exactly.
3. **Front end:** use only the Tailwind classes listed in this guide. New colours or components are added to this guide first, through a PR.
4. **Review:** reviewers check each wireframe and screen against sections 2 to 8.

## 8. The calm editorial look (CC-124, 2 Dec 2026)

The team's own style, inspired by current healthcare website designs (for example the "Curevo" template on Envato, viewed for ideas only; no code, images or layout were copied, and nothing was bought or downloaded).

| Piece | Rule |
| --- | --- |
| Headings | h1 and h2 use the display serif `--font-display` (Palatino Linotype, Palatino, Book Antiqua, Iowan Old Style, Georgia), already installed on Windows, macOS and phones, so no font is downloaded. Body text stays in the system sans. |
| Page ground | Mint 50 `#F1F8F5` behind every page. |
| Top bar | A floating deep-teal bar (`#083F51`) with rounded ends, 12 px from the top, sticky. Links are white pills; the current page has a white 15% pill. |
| Accent | Mint 300 `#9FE3C7` is the one bright colour: the "Book an appointment" button (visitors and patients) and the free-time pills. Brand deep on mint 300 is 9.9:1. |
| Home hero | Deep teal with the faint ruled lines of a day timetable; the free-times board is a glass card (white 10% with blur). White text on it is 11.4:1. |
| Footer | Deep teal like the top bar; text white 80% (8.7:1), links mint. |

## 10. Motion (CC-125, 2 Dec 2026)

Motion is calm and only gives feedback; it never decides when something can be used. All rules are in `client/src/index.css` (one comment per rule).

| Where | What moves | Duration and easing |
| --- | --- | --- |
| Home hero, on page load (once) | Headline and the line under it fade in and rise 8 px; the "Next free times" board fades in 120 ms later; its rows fade in 40 ms apart. The search box is not animated. | 250 ms (hero), 200 ms (board, rows), ease-out |
| Buttons (`btn-*`) and link-cards (`cc-press`) | Soft colour change on hover (no movement); press in to scale 0.98 while held | 150 ms, ease-out |
| Account menu (wide screens) and ☰ menu (phones) | Open: fade and 4 px slide. Close: at once | 150 ms, ease-out |
| Success and error boxes (`role="status"`, `role="alert"`) | Fade in, no movement | 200 ms, ease-out |
| Selected date, time-slot and filter buttons (`aria-pressed`) | Colour change | 200 ms, ease-out |
| Loading (`LoadingState`) | Three grey skeleton bars pulse gently 4 times, then stay still; the words stay for screen readers | 1.6 s per pulse, 4 times |

Rules:

- Short and calm: 150 to 250 ms, ease-out. Nothing flashes, and text never moves while someone may be reading it. Nothing loops forever, except the home picture strip added in CC-132, which has a Pause button (section 12.3).
- Never delay a click: buttons, links and form fields the user must use get no entrance animation. Fades start at opacity 0.01 (not 0), so an element counts as shown from the first moment.
- Reduced motion (WCAG 2.3.3): under `@media (prefers-reduced-motion: reduce)` every animation and transition finishes at once, delays are dropped and the press does not scale. `client/src/motion.test.jsx` checks the rule exists.
- No animation library: CSS keyframes, transitions and Tailwind only.

## 11. Pictures (CC-126, 3 Dec 2026)

> **Changed by CC-132 (7 Dec 2026):** the public pages now use photos of clinic scenes (section 12.2). Doctors in the directory still show only their initials, so the first rule below still holds for doctors.
- **No photos of people.** The demo doctors are not real, so a stock face next to a made-up name would mislead. Each doctor has their initials in a circle (`DoctorAvatar`), in one of six calm colours picked from the name, so a doctor always has the same colour. Every colour pair passes WCAG AA (4.5:1). A doctor uploading their own photo is future work (it needs upload, storage and checks).
- **Drawings, not stock images.** All drawings are our own SVG code in the same style as the dashboard one (teal line, white fill, mint and light-teal details), in `components/ui/Illustration.jsx`: the clinic on the home page, the phone beside Log in and Register (wide screens only), and the clipboard in every "nothing here yet" box.
- Every drawing and avatar is decorative (`aria-hidden`); the page says the same thing in words.

## 12. Template-quality look (CC-132, 7 Dec 2026)

CC-132 makes ChronoCare look like a current healthcare website. The colours, fonts, logo and components stay the ones in sections 2 to 5; what changes is the layout of the public pages, the use of photos and the amount of motion. The layout ideas (full-width photo hero, drifting picture strip, specialisation cards, dark feature band, large footer) come from studying current clinic websites; no code, text or image was copied.

### 12.1 Pages

| Page | What is new |
| --- | --- |
| Home (`/`) | Full-width deep-teal hero with a photo; the "Next free times" board floats over the photo. Then: Get started links, a short statement with a drifting picture strip, three promises (real free times, change online up to 2 hours before, private notes), specialisation cards with photos on a deep-teal band, How booking works beside a photo, and the clinics' phone numbers |
| About (`/about`) | New, in the top bar and the footer. What ChronoCare is for, who it helps (patients, reception, doctors and administrators) and the real number of clinics and specialisations from the API |
| Privacy policy (`/privacy`), Terms of use (`/terms`), Accessibility (`/accessibility`) | New. One layout: tabs, a contents list and one card per section. The privacy page answers CC-9 PRV-01 (what is collected, why, who sees it, how long it is kept, how to use your rights) from the CC-30 and CC-96 design decisions |
| Footer (every page) | A "book your next visit" band (visitors and patients), link columns (Patients, ChronoCare, Legal) and the emergency number |
| Log in and Register | The drawing is replaced by a photo of the clinic reception with the page's line over a deep-teal band (wide screens only) |
| Find a doctor | A photo banner with the title; doctor cards lift on hover and the name is in the display serif |
| Doctor profile | The doctor's card is a deep-teal band |
| Dashboards (patient, doctor, reception, admin) | `DashboardHero` is a deep-teal band with the title and the welcome line; anything under the title sits in a white strip. Stat cards have a large serif number and lift on hover |
| Help and 404 | Larger title with a photo (Help); a large "404" with two ways back |

### 12.2 Photos (replaces the first rule of section 11)

- Nine photos in `client/src/assets/photos/` (WebP, 48 to 105 KB each, about 570 KB in total), listed with their alt text in `photos/index.js`. They were made for ChronoCare and show no real patients, doctors or clinics.
- Photos set the scene (hero, reception, waiting area, consultations). **A doctor in the directory still has only their initials** (`DoctorAvatar`): a photo is never shown as if it were a real doctor.
- A photo that only repeats what the text says has `alt=""`; the hero and section photos have a short alt text.
- Specialisation cards pick a photo by the specialisation's name (`photoForSpecialisation`); an unknown name gets the general consultation photo.

### 12.3 Motion (adds to section 10)

| Where | What moves | Duration |
| --- | --- | --- |
| Sections on the public pages (`Reveal`) | Slide up 28 px and fade in once, the first time they scroll into view; cards in a row follow 120 ms apart | 700 ms |
| Hero and banner photos (`cc-ken-burns`) | Zoom out from 108 % to 100 %, once | 9 s |
| "Next free times" board | Bobs 10 px 3 times (`cc-float`); its dot pulses 5 times (`cc-live-dot`) | 6 s, 1.8 s |
| Home picture strip (`cc-marquee`) | Drifts sideways without end. **Pause pictures** button (WCAG 2.2.2) and pause on hover | 45 s per loop |
| Link cards (`cc-lift`) and photo cards (`cc-zoom`) | Lift 4 px with a deeper shadow; the photo zooms to 105 % | 250 ms, 700 ms |

Rules that still hold: feedback on buttons and menus stays 150 to 250 ms; fades start at opacity 0.01 so nothing counts as hidden; under reduced motion every one of these stops (`.cc-reveal` shows at once and the four decorative animations are set to `none`). `client/src/motion.test.jsx` checks that the picture strip is the only endless animation, that it has a pause class, and that reduced motion turns all four off.

### 12.4 Layout helpers

- `cc-bleed` lets a band (hero, specialisations) reach the screen edges from inside the centred page column; `Layout` clips sideways overflow so there is no horizontal scroll bar.
- `scroll-padding-top: 6rem` keeps anything scrolled into view below the sticky header, and every new page starts at the top (`Layout`). A link to the page you are already on (for example the footer's Book an appointment on Find a doctor) also goes back to the top, so no button seems to do nothing.
- `cc-eyebrow` is the small upper-case line above a section title.
