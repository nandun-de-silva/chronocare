'use strict';

// Private consultation notes written by the treating doctor (CC-106; CC-3 FR-DOC-05,
// CC-9 SEC-DATA-03, API design 7.4, security design 5.3 and 8).
// - Only the doctor of the appointment, and only for a Completed appointment.
// - One note per appointment (ConsultationNote.appointmentId is unique). Amending a note
//   is not offered: API design 7.4 keeps it disabled until an amendment policy is agreed.
// - Every read by the doctor is audited as NOTE_VIEWED:TREATING, and every new note as
//   PATIENT_RECORD_CHANGED, in the same transaction (SEC-LOG-02). The note text is never
//   written to the audit log (SEC-LOG-03).
// - Patient and administrator access are not part of this ticket, so these routes are
//   for doctors only.
const prisma = require('../lib/prisma');
const { DoctorDashboardError } = require('./doctor-dashboard.service');

const noteSelect = {
  id: true,
  notes: true,
  diagnosis: true,
  treatment: true,
  createdAt: true,
  updatedAt: true,
};

function positiveId(value, fieldName) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new DoctorDashboardError(`${fieldName} must be a positive integer.`, 400, 'INVALID_ID');
  }
  return id;
}

// The doctor's own Completed appointment, or 404 / 409. Anything that is not theirs
// answers 404 so the ID is not confirmed.
async function ownCompletedAppointment(tx, doctorId, appointmentId) {
  const appointment = await tx.appointment.findFirst({
    where: {
      id: appointmentId,
      lastTimeSlot: { is: { session: { is: { doctorId } } } },
    },
    select: { id: true, status: true, consultationNote: { select: noteSelect } },
  });
  if (!appointment) {
    throw new DoctorDashboardError('Appointment not found.', 404, 'APPOINTMENT_NOT_FOUND');
  }
  if (appointment.status !== 'Completed') {
    throw new DoctorDashboardError(
      'Notes can only be added to a Completed appointment.',
      409,
      'APPOINTMENT_NOT_COMPLETED',
    );
  }
  return appointment;
}

class ConsultationNoteService {
  constructor(database = prisma) {
    this.prisma = database;
  }

  async getNote({ doctorId, appointmentId, actor, ip } = {}) {
    const parsedDoctorId = positiveId(doctorId, 'doctorId');
    const parsedAppointmentId = positiveId(appointmentId, 'appointmentId');
    const userId = positiveId(actor?.userId, 'userId');

    return this.prisma.$transaction(async (tx) => {
      const appointment = await ownCompletedAppointment(tx, parsedDoctorId, parsedAppointmentId);
      const note = appointment.consultationNote;
      if (!note) return null; // nothing was read, so nothing to audit

      await tx.auditLog.create({
        data: {
          userId,
          action: 'NOTE_VIEWED:TREATING',
          recordType: 'ConsultationNote',
          recordId: String(note.id),
          ipAddress: ip || null,
        },
      });
      return note;
    });
  }

  async createNote({ doctorId, appointmentId, actor, ip, data } = {}) {
    const parsedDoctorId = positiveId(doctorId, 'doctorId');
    const parsedAppointmentId = positiveId(appointmentId, 'appointmentId');
    const userId = positiveId(actor?.userId, 'userId');

    try {
      return await this.prisma.$transaction(async (tx) => {
        const appointment = await ownCompletedAppointment(tx, parsedDoctorId, parsedAppointmentId);
        if (appointment.consultationNote) {
          throw new DoctorDashboardError(
            'This appointment already has a note.',
            409,
            'NOTE_ALREADY_EXISTS',
          );
        }

        const note = await tx.consultationNote.create({
          data: {
            appointmentId: appointment.id,
            doctorId: parsedDoctorId,
            notes: data.notes,
            diagnosis: data.diagnosis || null,
            treatment: data.treatment || null,
          },
          select: noteSelect,
        });

        await tx.auditLog.create({
          data: {
            userId,
            action: 'PATIENT_RECORD_CHANGED',
            recordType: 'ConsultationNote',
            recordId: String(note.id),
            ipAddress: ip || null,
          },
        });
        return note;
      });
    } catch (err) {
      // Two saves at the same moment: the unique appointmentId lets only one through.
      if (err?.code === 'P2002') {
        throw new DoctorDashboardError(
          'This appointment already has a note.',
          409,
          'NOTE_ALREADY_EXISTS',
        );
      }
      throw err;
    }
  }
}

const consultationNoteService = new ConsultationNoteService();

module.exports = { ConsultationNoteService, consultationNoteService };
