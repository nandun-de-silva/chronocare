'use strict';

const availabilityService = require('../services/availability.service');
const adminSchedulesService = require('../services/admin-schedules.service');
const { httpError } = require('../lib/http-error');
const { sessionSchema, sessionsQuery } = require('../schemas/admin-clinics.schema');
const { idParam } = require('../schemas/admin-doctors.schema');

function createAvailabilityController({
  service = availabilityService,
  scheduleService = adminSchedulesService,
  resolveDoctorId,
}) {
  if (typeof resolveDoctorId !== 'function') {
    throw new TypeError('resolveDoctorId must be supplied.');
  }

  function createRequestError(message, code = 'BAD_REQUEST') {
    return new service.AvailabilityServiceError(message, 400, code);
  }

  function requireString(value, fieldName) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw createRequestError(`${fieldName} is required and must be a non-empty string.`);
    }

    return value.trim();
  }

  function requirePositiveInteger(value, fieldName) {
    if (!Number.isInteger(value) || value <= 0) {
      throw createRequestError(`${fieldName} must be a positive integer.`);
    }

    return value;
  }

  function parseQueryId(value, fieldName) {
    if (value === undefined) {
      return undefined;
    }

    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
      throw createRequestError(`${fieldName} must be a positive integer.`);
    }

    return Number(value);
  }

  function parseIncludeInactive(value) {
    if (value === undefined) {
      return false;
    }

    if (value === 'true') {
      return true;
    }

    if (value === 'false') {
      return false;
    }

    throw createRequestError('includeInactive must be either true or false.');
  }

  function requireDateRange(query) {
    return {
      from: requireString(query.from, 'from'),
      to: requireString(query.to, 'to'),
    };
  }

  async function getDoctorId(req) {
    const doctorId = await resolveDoctorId(req);

    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      throw new service.AvailabilityServiceError(
        'The authenticated account is not linked to a valid doctor profile.',
        403,
        'DOCTOR_PROFILE_REQUIRED',
      );
    }

    return doctorId;
  }

  async function listSessions(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);
      const { from, to } = requireDateRange(req.query);
      const clinicId = parseQueryId(req.query.clinicId, 'clinicId');

      const data = await service.listDoctorSessions({
        doctorId,
        from,
        to,
        clinicId,
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function createSession(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);
      const body = req.body || {};

      // FR-AVL-01: the same rules as the administrator's sessions (FR-ADM-16, FR-ADM-17), so the
      // same service: it locks the doctor, refuses past sessions, respects blocked periods and
      // writes the audit row (CC-107).
      const data = await scheduleService.createSession(
        {
          doctorId,
          clinicId: requirePositiveInteger(body.clinicId, 'clinicId'),
          date: requireString(body.date, 'date'),
          startTime: requireString(body.startsAt, 'startsAt'),
          endTime: requireString(body.endsAt, 'endsAt'),
          slotLength: requirePositiveInteger(body.slotLength, 'slotLength'),
        },
        { actor: req.user, ip: req.ip },
      );

      res.status(201).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  // CC-107: the calendar of the doctor's own sessions, slots and blocked periods.
  async function getSchedule(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);
      const parsed = sessionsQuery.safeParse(req.query);

      if (!parsed.success) {
        throw httpError(
          400,
          'VALIDATION_ERROR',
          'Check the dates.',
          parsed.error.flatten().fieldErrors,
        );
      }

      const data = await scheduleService.ownSchedule(doctorId, parsed.data);

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function updateSession(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);

      const parsedId = idParam.safeParse(req.params.id);

      if (!parsedId.success) {
        throw httpError(400, 'VALIDATION_ERROR', 'Invalid session ID.');
      }

      const parsedBody = sessionSchema.safeParse(req.body);

      if (!parsedBody.success) {
        throw httpError(
          400,
          'VALIDATION_ERROR',
          'Check the session details.',
          parsedBody.error.flatten().fieldErrors,
        );
      }

      const data = await scheduleService.updateSession(parsedId.data, parsedBody.data, {
        actor: req.user,
        ip: req.ip,
        expectedDoctorId: doctorId,
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function listScheduleTemplates(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);
      const clinicId = parseQueryId(req.query.clinicId, 'clinicId');
      const includeInactive = parseIncludeInactive(req.query.includeInactive);

      const data = await service.listScheduleTemplates({
        doctorId,
        clinicId,
        includeInactive,
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function createScheduleTemplate(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);
      const body = req.body || {};

      const data = await service.createScheduleTemplate({
        doctorId,
        clinicId: requirePositiveInteger(body.clinicId, 'clinicId'),
        weekday: body.weekday,
        startsAt: requireString(body.startsAt, 'startsAt'),
        endsAt: requireString(body.endsAt, 'endsAt'),
        slotLength: requirePositiveInteger(body.slotLength, 'slotLength'),
        validFrom: requireString(body.validFrom, 'validFrom'),
        validUntil: requireString(body.validUntil, 'validUntil'),
      });

      res.status(201).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function listAvailabilityBlocks(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);
      const { from, to } = requireDateRange(req.query);
      const clinicId = parseQueryId(req.query.clinicId, 'clinicId');

      const data = await service.listAvailabilityBlocks({
        doctorId,
        from,
        to,
        clinicId,
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function createAvailabilityBlock(req, res, next) {
    try {
      const doctorId = await getDoctorId(req);
      const body = req.body || {};

      let clinicId;

      if (body.clinicId !== undefined && body.clinicId !== null) {
        clinicId = requirePositiveInteger(body.clinicId, 'clinicId');
      } else if (body.clinicId === null) {
        clinicId = null;
      }

      const data = await service.createAvailabilityBlock({
        doctorId,
        clinicId,
        date: requireString(body.date, 'date'),
        startsAt: requireString(body.startsAt, 'startsAt'),
        endsAt: requireString(body.endsAt, 'endsAt'),
        reason: body.reason,
      });

      res.status(201).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    listSessions,
    createSession,
    getSchedule,
    updateSession,
    listScheduleTemplates,
    createScheduleTemplate,
    listAvailabilityBlocks,
    createAvailabilityBlock,
  };
}

module.exports = { createAvailabilityController };
