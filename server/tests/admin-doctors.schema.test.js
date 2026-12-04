// CC-129: the site adds "Dr" in front of doctor names itself, so a title typed into the
// full name is removed on create and update. Names that only start with the letters
// "Dr" (Drew, Drona) must not change.
const { createDoctorSchema, updateDoctorSchema } = require('../src/schemas/admin-doctors.schema');

const valid = {
  fullName: 'Nimal Perera',
  email: 'nimal@example.com',
  mobileNumber: '0771234567',
  slmcNumber: 'SLMC-12345',
  specialisationId: 1,
  clinicIds: [1],
};

const createName = (fullName) => createDoctorSchema.parse({ ...valid, fullName }).fullName;
const updateName = (fullName) => updateDoctorSchema.parse({ fullName }).fullName;

describe('doctor full name: a typed title is removed (CC-129)', () => {
  it.each([
    ['Dr Test UAT Chavinda', 'Test UAT Chavinda'],
    ['Dr. Nimal Perera', 'Nimal Perera'],
    ['dr. Nimal Perera', 'Nimal Perera'],
    ['DR Nimal Perera', 'Nimal Perera'],
    ['Doctor Nimal Perera', 'Nimal Perera'],
    ['doctor Nimal Perera', 'Nimal Perera'],
    ['  Dr   Nimal Perera  ', 'Nimal Perera'],
  ])('create: "%s" is saved as "%s"', (typed, saved) => {
    expect(createName(typed)).toBe(saved);
  });

  it.each([
    ['Dr Kamal Silva', 'Kamal Silva'],
    ['dr. Kamal Silva', 'Kamal Silva'],
    ['Doctor Kamal Silva', 'Kamal Silva'],
  ])('update: "%s" is saved as "%s"', (typed, saved) => {
    expect(updateName(typed)).toBe(saved);
  });

  it.each(['Drew Silva', 'Drona Fernando', 'Doctorow Perera', 'Nimal Dr Perera'])(
    'does not change "%s"',
    (name) => {
      expect(createName(name)).toBe(name);
      expect(updateName(name)).toBe(name);
    },
  );

  it('checks the length after the title is removed', () => {
    const r = createDoctorSchema.safeParse({ ...valid, fullName: 'Dr A' });
    expect(r.success).toBe(false);
    expect(r.error.issues[0]).toMatchObject({ path: ['fullName'], message: 'Enter the full name' });
  });

  it('still asks for the name when it is missing', () => {
    const rest = { ...valid };
    delete rest.fullName;
    const r = createDoctorSchema.safeParse(rest);
    expect(r.error.issues[0]).toMatchObject({ path: ['fullName'], message: 'Enter the full name' });
  });
});
