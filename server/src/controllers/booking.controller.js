'use strict';

const bookingService = require('../services/booking.service');

function createBookingController({ service = bookingService } = {}) {
  function createRequestError(message, code = 'BAD_REQUEST') {
    return new service.BookingServiceError(message, 400, code);
  }

  function parsePositiveInteger(value, fieldName) {
    let parsed = value;

    // The API design example sends timeSlotId as a string, so accept both
    // positive JSON integers and strings containing positive integers.
    if (typeof value === 'string' && /^[1-9]\d*$/.test(value)) {
      parsed = Number(value);
    }

    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw createRequestError(`${fieldName} must be a positive integer.`);
    }

    return parsed;
  }

  function parseOptionalReason(value) {
    if (value === undefined || value === null) {
      return undefined;
    }

    if (typeof value !== 'string') {
      throw createRequestError('reason must be a string.');
    }

    if (value.trim().length > 500) {
      throw createRequestError('reason must not exceed 500 characters.');
    }

    return value.trim();
  }

  function getPatientIdentity(req) {
    const patientId = req.user?.patientId;
    const userId = req.user?.userId;

    if (!Number.isInteger(patientId) || patientId <= 0) {
      throw new service.BookingServiceError(
        'The authenticated account is not linked to a valid patient profile.',
        403,
        'PATIENT_PROFILE_REQUIRED',
      );
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      throw new service.BookingServiceError(
        'A valid authenticated user is required.',
        401,
        'UNAUTHENTICATED',
      );
    }

    return { patientId, userId };
  }

  async function createBooking(req, res, next) {
    try {
      const { patientId, userId } = getPatientIdentity(req);
      const body = req.body || {};

      const data = await service.createPendingBooking({
        patientId,
        userId,
        timeSlotId: parsePositiveInteger(body.timeSlotId, 'timeSlotId'),
        serviceId: parsePositiveInteger(body.serviceId, 'serviceId'),
        consultationTypeId: parsePositiveInteger(body.consultationTypeId, 'consultationTypeId'),
        reason: parseOptionalReason(body.reason),
      });

      res.status(201).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async function confirmBooking(req, res, next) {
    try {
      const { patientId, userId } = getPatientIdentity(req);

      const data = await service.confirmBooking({
        appointmentId: parsePositiveInteger(req.params.appointmentId, 'appointmentId'),
        patientId,
        userId,
        reason: parseOptionalReason(req.body?.reason),
      });

      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    createBooking,
    confirmBooking,
  };
}

module.exports = { createBookingController };
