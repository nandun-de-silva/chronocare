# ChronoCare UAT Kit

## Purpose
This kit supports user acceptance testing of the ChronoCare hospital appointment booking system against its agreed requirements.

## Preparation checklist
- [ ] Verify CC-59 Must journeys have passed.
- [ ] Verify there are no unresolved Critical or High severity defects.
- [ ] Confirm the application version and test environment.
- [ ] Prepare fictional patient, doctor and appointment data.
- [ ] Configure Mailpit for email verification and notifications.
- [ ] Prepare the required test accounts.
- [ ] Read the consent and instructions document.
- [ ] Assign anonymous participant codes.

## Test accounts
Use the seeded accounts where available:
- Administrator: admin@chronocare.test
- Doctor: doctor.0001@chronocare.test
- Receptionist: receptionist.0001@chronocare.test

If a seeded account requires a password reset, use the application's Forgot password process and the test email service. Do not assume a password.

## Test data and privacy
- Use fictional data only.
- Use example.test email addresses.
- Use fictional NIC values from 200099900001 to 200099900099 where required.
- Do not use real patient information or real medical records.
- Use anonymous participant codes such as P01, P02 and P03.
- Keep signed consent forms with the facilitator. Do not commit them to Git.

## Running UAT
1. Confirm the entry criteria.
2. Explain the session and obtain consent.
3. Assign the participant an anonymous code.
4. Follow the relevant scenario in uat-scripts.md.
5. Record the actual result in result-form.md.
6. Record feedback in feedback-form.md.
7. Record defects in defect-log.md.
8. Update uat-results.md using actual evidence.

## UAT-08
Recruit at least three people who are not members of the project team and have never used ChronoCare. Each participant should attempt the booking independently. The target is five steps or fewer and no more than three minutes, without assistance.

Agree on the definition of a step before the first session. Record actual results, including unsuccessful attempts.

## Known dependencies
UAT-04 depends on the doctor dashboard and doctor availability features being available in the selected test version. If unavailable, record the scenario as Blocked and explain why. Do not report it as passed.
