# ChronoCare CC-76 Mobile Wireframes

This folder documents the six mobile wireframes for Jira ticket **CC-76**. Each SVG is stored beside its desktop counterpart, in a `mobile/` subfolder of the screen's folder.

| Screen | Mobile SVG | Desktop wireframe location | Purpose |
|---|---|---|---|
| Booking Summary | `../booking-summary/mobile/CC-76-booking-summary-mobile.svg` | `../booking-summary/` | Review clinic, doctor, slot, reason and patient details; shows the 09:45 temporary hold; confirm or change selection. |
| Booking Confirmation | `../booking-confirmation/mobile/CC-76-booking-confirmation-mobile.svg` | `../booking-confirmation/` | Success state with reference TEST-BOOK-001, status Confirmed, full details and next actions. |
| Reschedule Appointment | `../reschedule-appointment/mobile/CC-76-reschedule-appointment-mobile.svg` | `../reschedule-appointment/` | Current appointment, new date (25 November 2026), available times with 11:00 AM selected, Confirm Reschedule / Go Back. |
| Cancel Appointment | `../cancel-appointment/mobile/CC-76-cancel-appointment-mobile.svg` | `../cancel-appointment/` | Cancellation warning, appointment details, reason options, Confirm Cancellation / Keep Appointment. |
| Doctor Dashboard | `../doctor-dashboard/mobile/CC-76-doctor-dashboard-mobile.svg` | `../doctor-dashboard/` | Summary cards, today's appointments, upcoming link, weekly availability overview, Manage Availability. |
| Availability Calendar | `../availability-calendar/mobile/CC-76-availability-calendar-mobile.svg` | `../availability-calendar/` | November 2026 calendar, legend, selected-date panel (25 November 2026) with slots, Manage Availability. |

## Frame size
Each SVG is **390 x 844 px** (`viewBox="0 0 390 844"`), one phone viewport with a top app bar, a bottom navigation bar and, on Reschedule and Cancel, a sticky action bar.

## Opening and importing
- **Browser:** open any `.svg` file directly in a browser.
- **Figma:** drag the file onto a Figma canvas or use File > Place image (Shift+Cmd/Ctrl+K). Text stays as editable text; groups are named (for example `app-header`, `bottom-navigation`, `sticky-actions`). Install Inter or switch to Arial if a fallback font appears.

## Status
These are **static wireframes**, not functional screens. Buttons, tabs, the calendar and the countdown are visual representations only. All data is fictional.
