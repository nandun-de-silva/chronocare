# CC-7 Existing systems study: eChannelling, Doc990 and oDoc

- **Jira ticket:** CC-7 (Sprint 1)
- **Owner:** Hiruni
- **Reviewer:** Ruksha
- **Sources:** official websites, FAQs and app store listings (accessed 29 Oct 2026), full list in section 7
- **Status:** Draft for the requirements review on Fri 6 Nov (freeze Sun 8 Nov)

## 1. Purpose and method

The team did not interview users. Instead, this study looks at three healthcare booking systems
already used in Sri Lanka to learn what patients expect, what works well, and where ChronoCare can do
better. The findings support the requirements in CC-2 to CC-6 and the assumptions in CC-11.

Method: the public websites, FAQs and app store listings of each system were read and compared
feature by feature, and the search screens were captured (section 6). These are the companies' own
descriptions, so a feature listed may not be available at every hospital. Sources are numbered S1 to
S10 and listed in section 7.

## 2. The systems studied


| System | Run by | What it is |
| --- | --- | --- |
| eChannelling | eChannelling PLC | Online doctor appointment booking through its website and mobile application. Its official FAQ reports a network of over 5,500 doctors across more than 260 hospitals in Sri Lanka (S1, S10). |
| Doc990 | Dialog Axiata PLC | Digital healthcare platform offering hospital doctor appointment booking, audio and video consultations, medicine delivery, laboratory test booking, and access to laboratory reports (S3, S4). It also provides an ongoing appointment number feature for participating hospitals (S9). |
| oDoc | oDoc | Digital healthcare platform offering video, audio and text consultations with healthcare practitioners. It also supports prescriptions, medicine delivery, and mobile laboratory services, with some services limited by location (S5, S6, S8). |


## 3. Feature comparison

**Method:** "Confirmed" means the feature is described or visible in the source cited. "Not confirmed"
means the sources reviewed did not show the feature; it does not mean the system definitely lacks it.
Features may differ between the website and the mobile app.

| Feature | eChannelling | Doc990 | oDoc | ChronoCare |
| --- | --- | --- | --- | --- |
| Search by doctor name | Confirmed: doctor-name field on the website (S10, Figure 1) and app search box (S2) | Confirmed: doctor-name field (S3, Figure 2) | Confirmed: doctor-name search on the public website (S5) | Yes (CC-5 FR-SRCH-08) |
| Search by specialisation | Confirmed: specialisation selector (S10, Figure 1) | Confirmed: specialisation selector (S3, Figure 2) | Confirmed: speciality selector on the public website (S5) | Yes (CC-5 FR-SRCH-02) |
| Search by hospital or clinic | Confirmed: hospital selector (S10, Figure 1) | Confirmed: hospital selector (S3, Figure 2) | Doctor profiles list hospital affiliations, but a hospital-search control was not confirmed (S5) | Yes (CC-5 FR-SRCH-04) |
| Search or filter by date | Confirmed: date field (S10, Figure 1) | Confirmed: date field (S3, Figure 2) | Not confirmed (S5, S6) | Yes (CC-5 FR-SRCH-05) |
| Filter by consultation type | Not confirmed | Audio and video consultations are offered, but a consultation-type filter was not confirmed (S4) | Video and audio consultations are offered, but a consultation-type filter was not confirmed (S6) | Yes (CC-5 FR-SRCH-06) |
| Book an appointment or consultation | Confirmed: doctor channelling (S2, S10) | Confirmed: doctor channelling and audio and video consultations (S3, S4) | Confirmed: online consultations with doctors (S6) | Yes (CC-3 FR-BOOK) |
| Booking history and rebooking | Confirmed: channelling history and booking again from a past appointment (S2) | Confirmed: booking history and booking the same doctor again (S4) | Not confirmed | History (CC-5 FR-PDASH-03) |
| Live appointment status or queue | Confirmed: appointment status tracking and the doctor's expected arrival time (S2) | Confirmed: ongoing appointment number, for selected sessions at selected hospitals (S4, S9) | Not confirmed | Status tracking (CC-3 FR-STAT) |
| Refunds and cancellations | Conditional: refund through the No Show Refund service and its conditions (S1, S2) | Conditional: No Show Refund, subject to eligibility and chosen when booking (S3, S4) | Conditional: refund or another doctor if the doctor cancels; fees may apply when the patient cancels (S6) | Not in the default scope; online payment is optional (CC-3 FR-BOOK-11) |
| Video or audio consultation | Confirmed: video consultation through the app is advertised on the website (S10, Figure 1); app release notes mention eHospital video calls (S2) | Confirmed: audio and video consultations (S4) | Confirmed: video and audio consultations (S6) | Consultation type (CC-3 A6) |
| Online payment | Confirmed: cards and mCash are listed (S2) | Payment is taken for bookings; the methods were not confirmed (S4) | Confirmed: MintPay and KOKO were added as payment methods, from the app's version history (S8) | Optional online payment (CC-3 FR-BOOK-11) |
| Prescriptions, medicine delivery and laboratory services | Confirmed: medicine delivery and laboratory services (S2) | Confirmed: medicine delivery and laboratory services (S4) | Confirmed: prescriptions, medicine delivery and laboratory services (S6, S8) | Out of scope for this version |
| Languages | English app (S2) | Website shows Sinhala content and a language switch (Figure 2); the app lists English (S4) | The app lists English, Sinhala and Tamil (S8) | English only (CC-10 NFR-USE-05) |
| Customer support and complaints | Contact details are published; a complaint facility with tracked statuses was not confirmed (S1, S7) | Phone and email support are published; a complaint facility with tracked statuses was not confirmed (S3) | Support contact details are published; a complaint facility with tracked statuses was not confirmed (S5) | Yes (CC-4 FR-SUP) |
| Clinic administration tools and reports | Not confirmed in the public sources | Not confirmed in the public sources | Not confirmed in the public sources | Yes (CC-6) |
| Doctor dashboard and availability management | Public booking pages show available sessions; a clinic-side doctor dashboard was not confirmed | Public booking pages show doctor sessions; a clinic-side doctor dashboard was not confirmed | Public doctor profiles and consultation options are shown; a clinic-side doctor dashboard was not confirmed | Yes (CC-3 FR-AVL, FR-DOC) |

## 4. Strengths and weaknesses

| System | Strengths | Weaknesses or gaps found |
| --- | --- | --- |
| eChannelling | Very large network; search by doctor name, specialisation, hospital and date (Figure 1); booking again from history and the doctor's expected arrival time (S2); No Show Refund (S1); video consultations through the app (Figure 1). | A marketplace for many hospitals, rather than a system specifically designed to manage one clinic network. Contact details are published (S7), but a complaint facility with tracked statuses was not confirmed in the sources reviewed. |
| Doc990 | Search by doctor, specialisation, hospital and date (Figure 2); booking history, booking the same doctor again and the ongoing appointment number (S4, S9); audio and video consultations, medicine delivery and lab tests in one app (S4); Sinhala content on the website (Figure 2). | The ongoing appointment number is available only at selected hospitals (S9). The public sources reviewed provide limited information about clinic-side schedule management and reporting tools. |
| oDoc | Doctors described as registered with the Sri Lanka Medical Council (S8); consult from home by video or audio (S6); prescriptions, medicine delivery and lab tests (S8); app in English, Sinhala and Tamil (S8). | The sources reviewed focus mainly on online consultations and related services. Physical clinic booking, reception functions and clinic-side schedule management were not confirmed in the sources reviewed. |

## 5. What ChronoCare will adopt or do better

| No. | Finding | Decision for ChronoCare | Linked requirement |
| --- | --- | --- | --- |
| L1 | All three let patients search by doctor name and speciality; eChannelling and Doc990 also by hospital and date. | Search by specialisation, clinic, availability, consultation type and doctor name, with filters combined. | CC-5 FR-SRCH-02 to 08 |
| L2 | eChannelling and Doc990 let patients view past bookings and book the same doctor again (S2, S4). | Show previous appointments; a "book again" button can be considered in CC-12. | CC-5 FR-PDASH-03 |
| L3 | Both channelling systems show live progress: eChannelling the doctor's expected arrival time, Doc990 the ongoing appointment number at selected hospitals (S2, S4, S9). | Clear appointment statuses; a live queue number is a possible later feature. | CC-3 FR-STAT |
| L4 | Booking from available sessions | | L4 | Booking from available sessions: eChannelling and Doc990 allow patients to book from the available sessions shown (S3, S10). However, the sources reviewed do not establish whether every booking is automatically confirmed or requires additional approval. | Provide timely booking status updates. Automatically confirm appointments only when doctor availability is verified and booking rules are satisfied. If additional approval is required, assign the appointment a **Pending Approval** status until an authorised person approves or rejects it. | CC-3 A1, FR-BOOK-04 |
| L5 | eChannelling and Doc990 have a public doctor-search form (Figures 1 and 2). oDoc has a public doctor list, doctor-name search and speciality selector on its website (S5). Whether login is needed before booking was not checked. | Allow visitors to search without logging in, but require login before booking. | CC-2 A4, CC-5 A3 |
| L6 | Doctor registration verification: oDoc describes its doctors as registered with the Sri Lanka Medical Council (S8). | Introduce a doctor registration verification process. Administrators should verify doctors' SLMC registration details against relevant official records before activating their profiles. The system should record the verification status. | CC-6 FR-ADM-01, A2 |
| L7 | All three take payment online. eChannelling lists cards and mCash (S2) and oDoc lists MintPay and KOKO (S8); Doc990's methods were not confirmed. | Online payment is optional for us; pay at the clinic by default. | CC-3 FR-BOOK-11, A4 |
| L8 | All three publish contact details, but none was confirmed to have a complaint facility with tracked statuses and replies (S3, S5, S7). | A support facility with statuses and replies is a way ChronoCare can do better. | CC-4 FR-SUP |
| L9 | These are marketplaces; clinic-side tools are not public. | ChronoCare also gives clinics a doctor dashboard, reception functions, admin management and reports. | CC-3, CC-4, CC-6 |
| L10 | Multilingual support: oDoc provides its app in English, Sinhala and Tamil (S8), while Doc990 also provides Sinhala content on its website (Figure 2). | Provide English support in the initial version, with Sinhala and Tamil considered as future enhancements to improve accessibility for local patients. | CC-10 NFR-USE-05 |

## 6. Screenshots

These screenshots were captured on 29 October 2026 from the public websites. They show the doctor
search or doctor list screen of each system.

### Figure 1: eChannelling doctor search screen

![eChannelling doctor search screen](images/CC-7-echannelling.png)

*Source: eChannelling website (S10), captured on 29 October 2026.*

### Figure 2: Doc990 doctor search screen

![Doc990 doctor search screen](images/CC-7-doc990.png)

*Source: Doc990 search and bookings page (S3), captured on 29 October 2026.*

### Figure 3: oDoc doctor list screen

![oDoc doctor list screen](images/CC-7-odoc.png)

*Source: oDoc website (S5), captured on 29 October 2026.*

## 7. References

- **S1** eChannelling (n.d.c) *General FAQs*. Available at: https://blogs.echannelling.com/general-faqs/ (Accessed: 29 October 2026).
- **S2** Apple App Store (2026b) *eChannelling*. Available at: https://apps.apple.com/lk/app/echannelling/id1087304077 (Accessed: 29 October 2026).
- **S3** Doc990 (n.d.) *Search and bookings*. Available at: https://www.doc.lk/search-bookings (Accessed: 29 October 2026).
- **S4** Apple App Store (2026c) *Doc990*. Available at: https://apps.apple.com/lk/app/doc990/id1066242520 (Accessed: 29 October 2026).
- **S5** oDoc (n.d.a) *oDoc*. Available at: https://www.odoc.life/ (Accessed: 29 October 2026).
- **S6** oDoc (n.d.b) *Frequently asked questions*. Available at: https://www.odoc.life/faq/ (Accessed: 29 October 2026).
- **S7** eChannelling (n.d.b) *Contact us*. Available at: https://blogs.echannelling.com/contact-us/ (Accessed: 29 October 2026).
- **S8** Apple App Store (2026a) *oDoc - Video Consultations*. Available at: https://apps.apple.com/lk/app/odoc-video-consultations/id1263423673 (Accessed: 29 October 2026).
- **S9** Dialog Axiata (2019) *Doc990 introduces Ongoing Appointment Number feature for Asiri Hospitals*. Available at: https://www.dialog.lk/news/Doc990-introduces-Ongoing-Appointment-Number-feature-for-Asiri-Hospitals (Accessed: 29 October 2026).
- **S10** eChannelling (n.d.a) *eChannelling*. Available at: https://www.echannelling.com/ (Accessed: 29 October 2026).


## 8. Questions for the review meeting (Fri 6 Nov)

1. Should ChronoCare have a "book again" button for a previous appointment (L2)?
2. Is a live queue number (as in Doc990) worth adding later (L3)?
3. Do we need Sinhala and Tamil, or is English enough for this version (L10)?
