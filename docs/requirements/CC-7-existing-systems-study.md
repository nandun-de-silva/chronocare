# CC-7 Existing systems study: eChannelling, Doc990 and oDoc

- **Jira ticket:** CC-7 (Sprint 1)
- **Owner:** Hiruni
- **Reviewer:** Ruksha
- **Sources:** public app store listings and news articles (accessed 29 Oct 2026), see section 7
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose and method

The team did not interview users. Instead, this study looks at three healthcare booking systems
already used in Sri Lanka to learn what patients expect, what works well, and where ChronoCare can do
better. The findings support the requirements in CC-2 to CC-6 and the assumptions in CC-11.

Method: the public descriptions of each system (app store pages and news releases from the companies)
were read and compared feature by feature. These are the companies' own descriptions, so a feature
listed may not be available at every hospital. 

## 2. The systems studied

| System | Run by | What it is |
| --- | --- | --- |
| eChannelling | eChannelling PLC | Doctor channelling (appointment booking) across more than 150 hospitals and medical centres in Sri Lanka, by website and mobile app. |
| Doc990 | Digital Health (Pvt) Ltd, linked to Dialog | Doctor channelling across about 140 hospitals, plus video consultations, medicine delivery and lab tests. |
| oDoc | oDoc | Mainly online video, audio and text consultations with doctors registered with the Sri Lanka Medical Council, plus prescriptions and medicine delivery. |

## 3. Feature comparison

**Method:** Yes = the feature is described in a public app listing or official website/FAQ. Not stated = the public sources reviewed did not clearly confirm the feature. Features may differ between the website and mobile app.

| Feature | eChannelling | Doc990 | oDoc | ChronoCare |
| --- | --- | --- | --- | --- |
| Search by doctor name | Yes | Yes | Yes (after registration) | Yes (CC-5 FR-SRCH-08) |
| Search by specialisation | Yes | Yes | Yes (60+ specialisations) | Yes (CC-5 FR-SRCH-02) |
| Search by hospital or clinic | Yes | Yes | Not applicable (online consultations only) | Yes (CC-5 FR-SRCH-04) |
| Filter by date or availability | Yes (available dates and sessions) | Yes (search by date) | Not stated | Yes (CC-5 FR-SRCH-05) |
| Filter by consultation type | Not stated | Not stated | Not stated | Yes (CC-5 FR-SRCH-06) |
| Book a time slot | Yes | Yes | Yes (online consultation) | Yes (CC-3 FR-BOOK) |
| Booking history and rebooking | Yes (channel history and rebooking) | Yes (My Bookings and rebooking) | Not stated | History yes (CC-5 FR-PDASH-03) |
| Live appointment status | Yes (doctor's expected arrival time) | Yes (ongoing appointment number) | Not stated | Status tracking (CC-3 FR-STAT) |
| Refund for unused booking | Conditional; app listing advertises refunds, but FAQ states that refunds and cancellations are restricted | Conditional no-show refund service | Refunds may be available in specific cases, such as doctor cancellation | Not in scope (no payment by default) |
| Video or audio consultation | Tele-channelling is listed; specific audio/video functionality not confirmed | Yes (audio/video consultation) | Yes (main service) | Consultation type only (CC-3 A6) |
| Online payment | Cards and supported mobile payment options | Cards, mobile payments and phone-bill payment | Cards and phone-bill payment | Optional (CC-3 FR-BOOK-11) |
| Prescriptions, medicine delivery and lab tests | Medicine delivery, laboratory tests and health packages | Prescriptions, medicine delivery and laboratory services | Prescriptions, medicine delivery and laboratory services | Out of scope |
| Support, complaints and feedback | Customer-care contact available; dedicated complaint tracking not stated | Phone and email support; dedicated complaint tracking not stated | 24/7 customer-care contact, email and Facebook; dedicated complaint tracking not stated | Yes (CC-4 FR-SUP) |
| Clinic admin tools and reports | Not stated (hospital-side tools not publicly documented) | Not stated | Not stated | Yes (CC-6) |
| Doctor dashboard and availability management | Not stated | Not stated | Not stated | Yes (CC-3 FR-AVL, FR-DOC) |

**Sources reviewed:** [eChannelling official FAQ](https://blogs.echannelling.com/general-faqs/), [eChannelling App Store listing](https://apps.apple.com/lk/app/echannelling/id1087304077), [Doc990 official FAQ](https://www.doc.lk/faq), [Doc990 App Store listing](https://apps.apple.com/lk/app/doc990/id1066242520), and [oDoc official FAQ](https://www.odoc.life/faq/).

## 4. Strengths and weaknesses

| System | Strengths | Weaknesses or gaps found |
| --- | --- | --- |
| eChannelling | Very large network; simple one-box search (surname, speciality or hospital); rebooking from history; shows the doctor's expected arrival time; refunds. | A marketplace for many hospitals, not a tool for running one clinic network. No public support or complaint facility was found. |
| Doc990 | Search by doctor, speciality, hospital or date; ongoing appointment number; many payment options, including adding the fee to the phone bill; extra services in one app. | Many services in one app can make it harder to use. Listings mention many features but give little on how clinics manage schedules or reports. |
| oDoc | Verified SLMC-registered doctors; consult from home by video, audio or text; prescriptions and medicine delivery; trilingual. | Focused on online consultations, so it does not cover booking at a physical clinic, clinic schedules or reception work. |

## 5. What ChronoCare will adopt or do better

| No. | Finding | Decision for ChronoCare | Linked requirement |
| --- | --- | --- | --- |
| L1 | All three let patients search by speciality; two also by doctor name and hospital. | Search by specialisation, clinic, availability, consultation type and doctor name, with filters combined. | CC-5 FR-SRCH-02 to 08 |
| L2 | eChannelling and Doc990 let patients view past bookings and rebook. | Show previous appointments; a "book again" button can be considered in CC-12. | CC-5 FR-PDASH-03 |
| L3 | Both channelling apps show live status (arrival time or current number). | Clear appointment statuses; live queue number is a possible later feature. | CC-3 FR-STAT |
| L4 | Booking is confirmed instantly. | Bookings are confirmed immediately. | CC-3 A1, FR-BOOK-04 |
| L5 | eChannelling: public doctor-search form available. Doc990: public doctor-search form available. oDoc: public doctor list, doctor-name search and speciality selector available on the website; login requirement before booking not verified. | Allow visitors to search without logging in, but require login before booking. | CC-2 A4, CC-5 A3 |
| L6 | oDoc stresses that its doctors are SLMC-registered. | Record SLMC number for every doctor. | CC-6 FR-ADM-01, A2 |
| L7 | Payment is central in all three, using cards and mobile wallets. | Online payment is optional for us; pay at clinic by default. | CC-3 FR-BOOK-11, A4 |
| L8 | No public support or complaint facility was found in the sources read. | A dedicated support facility with statuses and replies is a way ChronoCare can do better. | CC-4 FR-SUP |
| L9 | These are marketplaces; clinic-side tools are not public. | ChronoCare also gives clinics a doctor dashboard, reception functions, admin management and reports. | CC-3, CC-4, CC-6 |
| L10 | oDoc is trilingual. | English only in this version; Sinhala and Tamil are a question for the review. | CC-10 |


## 6. Screenshots
The following screenshots were captured on 29 October 2026 from the publicly accessible websites or app interfaces. They provide visual examples of the doctor search or consultation interfaces reviewed.

### Figure 1: eChannelling doctor search screen
![eChannelling doctor search screen](images/CC-7-echannelling.png)
*Source: eChannelling (2026), screenshot captured on 29 October 2026.*

### Figure 2: Doc990 doctor search screen
![Doc990 doctor search screen](images/CC-7-doc990.png)
*Source: Doc990 (2026), screenshot captured on 29 October 2026.*

### Figure 3: oDoc doctor list or consultation screen
![oDoc doctor list or consultation screen](images/CC-7-odoc.png)
*Source: oDoc (2026), screenshot captured on 29 October 2026.*


## 7. References

Apple App Store (2026a) *eChannelling*. Available at: https://apps.apple.com/lk/app/echannelling/id1087304077 (Accessed: 29 October 2026).

Apple App Store (2026b) *Doc990*. Available at: https://apps.apple.com/lk/app/doc990/id1066242520 (Accessed: 29 October 2026).

Apple App Store (2026c) *oDoc • Video Consultations*. Available at: https://apps.apple.com/lk/app/odoc-video-consultations/id1263423673 (Accessed: 29 October 2026).

Dialog Axiata (2019) *Doc990 introduces Ongoing Appointment Number feature for Asiri Hospitals*. Available at: https://www.dialog.lk/news/Doc990-introduces-Ongoing-Appointment-Number-feature-for-Asiri-Hospitals (Accessed: 29 October 2026).

Daily FT (2018) *Subscribe and rest easy: Free unlimited medical consultations now on oDoc*. Available at: https://www.ft.lk/healthcare/Subscribe-and-rest-easy-Free-unlimited-medical-consultations-now-on-oDoc/45-663345 (Accessed: 29 October 2026).

## 8. Questions for the review meeting (Fri 6 Nov)

1. Should ChronoCare have a "book again" button for a previous appointment (L2)?
2. Is a live queue number (as in Doc990) worth adding later (L3)?
3. Do we need Sinhala and Tamil, or is English enough for this version (L10)?
