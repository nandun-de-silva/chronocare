'use strict';

const {
  DoctorCatalogService,
  DoctorCatalogError,
} = require('../src/services/doctor-catalog.service');

const { parseColomboDateTime } = require('../src/utils/colombo-time');

function createDatabase() {
  return {
    doctor: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    doctorClinic: {
      findFirst: jest.fn(),
    },
    timeSlot: {
      findMany: jest.fn(),
    },
    availabilityBlock: {
      findMany: jest.fn(),
    },
  };
}

function createDoctor() {
  return {
    id: 1,
    biography: 'Experienced cardiologist.',
    consultationFee: 3500,
    user: {
      fullName: 'Dr. Nimal Perera',
    },
    specialisation: {
      id: 2,
      name: 'Cardiology',
    },
    clinics: [
      {
        clinic: {
          id: 1,
          name: 'Kandy Clinic',
          address: 'Kandy',
          city: 'Kandy',
        },
      },
    ],
    services: [
      {
        service: {
          id: 1,
          name: 'Cardiology Consultation',
          description: 'Cardiology consultation.',
          usualDuration: 30,
        },
      },
    ],
    consultationTypes: [
      {
        consultationType: {
          id: 1,
          name: 'In-person',
          description: 'Attend the clinic.',
        },
      },
    ],
  };
}

describe('DoctorCatalogService', () => {
  let database;
  let service;

  beforeEach(() => {
    database = createDatabase();
    service = new DoctorCatalogService(database);
  });

  describe('listDoctors', () => {
    it('returns patient-safe doctor details in the expected format', async () => {
      database.doctor.findMany.mockResolvedValue([createDoctor()]);

      const result = await service.listDoctors();

      expect(result).toEqual([
        {
          id: 1,
          name: 'Dr. Nimal Perera',
          biography: 'Experienced cardiologist.',
          specialisation: {
            id: 2,
            name: 'Cardiology',
          },
          clinics: [
            {
              id: 1,
              name: 'Kandy Clinic',
              address: 'Kandy',
              city: 'Kandy',
            },
          ],
          services: [
            {
              id: 1,
              name: 'Cardiology Consultation',
              description: 'Cardiology consultation.',
              usualDuration: 30,
            },
          ],
          consultationTypes: [
            {
              id: 1,
              name: 'In-person',
              description: 'Attend the clinic.',
            },
          ],
          fee: 3500,
        },
      ]);

      expect(database.doctor.findMany).toHaveBeenCalledTimes(1);

      const query = database.doctor.findMany.mock.calls[0][0];

      expect(query.where.isActive).toBe(true);
      expect(query.where.user.is.isActive).toBe(true);
      expect(query.where.specialisation.is.isActive).toBe(true);
    });

    it('supports filtering by specialisation and clinic', async () => {
      database.doctor.findMany.mockResolvedValue([]);

      await service.listDoctors({
        specialisationId: '2',
        clinicId: '1',
      });

      const query = database.doctor.findMany.mock.calls[0][0];

      expect(query.where.specialisationId).toBe(2);
      expect(query.where.clinics.some.clinicId).toBe(1);
    });

    it('supports searching by name or specialisation or service', async () => {
      database.doctor.findMany.mockResolvedValue([]);

      await service.listDoctors({
        search: 'Cardiology',
      });

      const query = database.doctor.findMany.mock.calls[0][0];

      expect(query.where.OR).toHaveLength(3);
      expect(query.where.OR[0].user.is.fullName.contains).toBe('Cardiology');
      expect(query.where.OR[1].specialisation.is.name.contains).toBe('Cardiology');
    });

    it('returns an empty array when no doctors match', async () => {
      database.doctor.findMany.mockResolvedValue([]);

      await expect(service.listDoctors()).resolves.toEqual([]);
    });

    it('rejects an invalid specialisation ID', async () => {
      await expect(
        service.listDoctors({
          specialisationId: 'invalid',
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_ID',
      });

      expect(database.doctor.findMany).not.toHaveBeenCalled();
    });

    it('rejects an invalid clinic ID', async () => {
      await expect(
        service.listDoctors({
          clinicId: '-1',
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_ID',
      });
    });

    it('rejects search text longer than 100 characters', async () => {
      await expect(
        service.listDoctors({
          search: 'a'.repeat(101),
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_SEARCH',
      });
    });

    it('returns null when the doctor fee is not configured', async () => {
      database.doctor.findMany.mockResolvedValue([
        {
          ...createDoctor(),
          consultationFee: null,
        },
      ]);

      const result = await service.listDoctors();

      expect(result[0].fee).toBeNull();
    });
  });

  describe('getDoctorById', () => {
    it('returns the requested doctor', async () => {
      database.doctor.findFirst.mockResolvedValue(createDoctor());

      const result = await service.getDoctorById('1');

      expect(result.id).toBe(1);
      expect(result.name).toBe('Dr. Nimal Perera');

      expect(database.doctor.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 1,
            isActive: true,
          }),
        }),
      );
    });

    it('returns 404 when the doctor is not available', async () => {
      database.doctor.findFirst.mockResolvedValue(null);

      await expect(service.getDoctorById('1')).rejects.toMatchObject({
        status: 404,
        code: 'DOCTOR_NOT_AVAILABLE',
      });
    });

    it('rejects an invalid doctor ID', async () => {
      await expect(service.getDoctorById('abc')).rejects.toBeInstanceOf(DoctorCatalogError);

      expect(database.doctor.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('listAvailableSlots', () => {
    const slotStart = (time) => parseColomboDateTime('2026-11-17', time);

    function createSlot(id, startTime, endTime, allocation = null) {
      return {
        id,
        sessionId: 10,
        startsAt: slotStart(startTime),
        endsAt: slotStart(endTime),
        activeAllocation: allocation,
        session: {
          id: 10,
          clinic: {
            id: 1,
            name: 'Kandy Clinic',
            city: 'Kandy',
          },
        },
      };
    }

    beforeEach(() => {
      database.doctor.findFirst.mockResolvedValue({
        id: 1,
      });

      database.timeSlot.findMany.mockResolvedValue([
        createSlot(101, '09:00', '09:30'),
        createSlot(102, '10:00', '10:30'),
        createSlot(103, '11:00', '11:30', { id: 501 }),
      ]);

      database.availabilityBlock.findMany.mockResolvedValue([
        {
          clinicId: 1,
          startsAt: slotStart('08:45'),
          endsAt: slotStart('09:15'),
        },
      ]);
    });

    it('TC-SRCH-13 returns only future, unallocated slots outside availability blocks', async () => {
      const result = await service.listAvailableSlots({
        doctorId: '1',
        from: '2026-11-17',
        to: '2026-11-17',
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 102,
        sessionId: 10,
        startsAt: slotStart('10:00'),
        endsAt: slotStart('10:30'),
        clinic: {
          id: 1,
          name: 'Kandy Clinic',
          city: 'Kandy',
        },
      });
    });

    it('checks that the doctor is active before searching for slots', async () => {
      await service.listAvailableSlots({
        doctorId: '1',
        from: '2026-11-17',
        to: '2026-11-17',
      });

      expect(database.doctor.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 1,
            isActive: true,
          }),
        }),
      );
    });

    it('rejects a date range with an invalid date', async () => {
      await expect(
        service.listAvailableSlots({
          doctorId: '1',
          from: '2026-02-30',
          to: '2026-03-01',
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_DATE_RANGE',
      });

      expect(database.timeSlot.findMany).not.toHaveBeenCalled();
    });

    it('rejects a date range where the end is before the start', async () => {
      await expect(
        service.listAvailableSlots({
          doctorId: '1',
          from: '2026-11-20',
          to: '2026-11-17',
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_DATE_RANGE',
      });
    });

    it('rejects a date range exceeding the maximum', async () => {
      await expect(
        service.listAvailableSlots({
          doctorId: '1',
          from: '2026-11-01',
          to: '2026-12-02',
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: 'DATE_RANGE_TOO_LARGE',
      });
    });

    it('returns 404 when the doctor is inactive or missing', async () => {
      database.doctor.findFirst.mockResolvedValue(null);

      await expect(
        service.listAvailableSlots({
          doctorId: '1',
          from: '2026-11-17',
          to: '2026-11-17',
        }),
      ).rejects.toMatchObject({
        status: 404,
        code: 'DOCTOR_NOT_AVAILABLE',
      });

      expect(database.timeSlot.findMany).not.toHaveBeenCalled();
    });

    it('rejects a clinic not assigned to the doctor', async () => {
      database.doctorClinic.findFirst.mockResolvedValue(null);

      await expect(
        service.listAvailableSlots({
          doctorId: '1',
          from: '2026-11-17',
          to: '2026-11-17',
          clinicId: '99',
        }),
      ).rejects.toMatchObject({
        status: 404,
        code: 'DOCTOR_CLINIC_NOT_AVAILABLE',
      });

      expect(database.timeSlot.findMany).not.toHaveBeenCalled();
    });

    it('filters slots using the selected clinic', async () => {
      database.doctorClinic.findFirst.mockResolvedValue({
        id: 1,
      });

      await service.listAvailableSlots({
        doctorId: '1',
        from: '2026-11-17',
        to: '2026-11-17',
        clinicId: '1',
      });

      const query = database.timeSlot.findMany.mock.calls[0][0];

      expect(query.where.session.is.clinicId).toBe(1);
      expect(database.doctorClinic.findFirst).toHaveBeenCalledTimes(1);
    });
  });
});
