// Our own error messages and defaults still work after the Zod 4 upgrade (CC-90).
// Zod 4 silently ignores the Zod 3 options required_error, invalid_type_error and errorMap,
// so without these tests the forms would fall back to "Invalid input: expected string".
const { closureRequestSchema } = require('../src/schemas/account-closure.schema');
const { createDoctorSchema } = require('../src/schemas/admin-doctors.schema');
const { createServiceSchema } = require('../src/schemas/admin-services.schema');
const { registerSchema } = require('../src/schemas/register.schema');
const { doctorSearchQuery } = require('../src/schemas/search.schema');

// The messages Zod gives for each field, as { field: [messages] }.
function fieldMessages(schema, input) {
  const result = schema.safeParse(input);
  expect(result.success).toBe(false);
  const messages = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.');
    (messages[field] ||= []).push(issue.message);
  }
  return messages;
}

describe('Zod 4 error messages (CC-90)', () => {
  it('admin doctor form: missing and wrong-type fields keep our messages', () => {
    const missing = fieldMessages(createDoctorSchema, {});
    expect(missing.fullName).toContain('Enter the full name');
    expect(missing.email).toContain('Enter the email address');
    expect(missing.specialisationId).toContain('Choose a specialisation');
    expect(missing.clinicIds).toContain('Choose at least one clinic');

    const wrongType = fieldMessages(createDoctorSchema, { fullName: 5, specialisationId: '3' });
    expect(wrongType.fullName).toContain('Enter the full name');
    expect(wrongType.specialisationId).toContain('Choose a specialisation');
  });

  it('admin service form: missing fields keep our messages', () => {
    const missing = fieldMessages(createServiceSchema, {});
    expect(missing.name).toContain('Enter the service name');
    expect(missing.description).toContain('Enter a short description');
    expect(missing.usualDuration).toContain('Enter the usual length in minutes');
  });

  it('registration: privacy notice version and consent keep our messages', () => {
    const missing = fieldMessages(registerSchema, {});
    expect(missing.privacyNoticeVersion).toContain('Read the privacy notice before you register');
    expect(missing.privacyConsent).toContain(
      'Confirm that you have read the privacy notice to register',
    );
    const notTicked = fieldMessages(registerSchema, { privacyConsent: false });
    expect(notTicked.privacyConsent).toContain(
      'Confirm that you have read the privacy notice to register',
    );
  });

  it('close account: an unticked box keeps our message', () => {
    expect(fieldMessages(closureRequestSchema, { confirm: false }).confirm).toEqual([
      'Tick the box to confirm that your data will be erased.',
    ]);
  });

  it('doctor search: page and limit default to the numbers 1 and 20', () => {
    const query = doctorSearchQuery.parse({});
    expect(query.page).toBe(1);
    expect(query.limit).toBe(20);
    const blank = doctorSearchQuery.parse({ page: '', limit: '' });
    expect(blank.page).toBe(1);
    expect(blank.limit).toBe(20);
  });
});
