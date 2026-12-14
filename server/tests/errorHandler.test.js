'use strict';

const errorHandler = require('../src/middleware/errorHandler');

describe('Error handler middleware', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {};

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    next = jest.fn();

    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('includes affected appointment details for BOOKED_SLOTS_AFFECTED', () => {
    const details = {
      affectedAppointmentCount: 1,
      affectedAppointments: [
        {
          timeSlotId: 101,
          appointment: {
            id: 500,
            reference: 'CC-APT-500',
            status: 'Confirmed',
          },
        },
      ],
    };

    const error = new Error('The block cannot be created because an affected slot is booked.');

    error.status = 409;
    error.code = 'BOOKED_SLOTS_AFFECTED';
    error.details = details;

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'BOOKED_SLOTS_AFFECTED',
        message: 'The block cannot be created because an affected slot is booked.',
        details,
      },
    });
  });

  it('does not expose details for other client errors', () => {
    const error = new Error('The requested resource is invalid.');

    error.status = 400;
    error.code = 'INVALID_REQUEST';
    error.details = {
      internalInformation: 'This should not be exposed.',
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_REQUEST',
        message: 'The requested resource is invalid.',
      },
    });
  });

  it('hides internal error messages and details for server errors', () => {
    const error = new Error('Database connection password details.');

    error.status = 500;
    error.code = 'DATABASE_FAILURE';
    error.details = {
      internalInformation: 'Sensitive internal data.',
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'DATABASE_FAILURE',
        message: 'Something went wrong. Please try again later.',
      },
    });

    expect(console.error).toHaveBeenCalledWith(error);
  });

  it('uses BAD_REQUEST and a generic message when a client error is not one of ours', () => {
    // CC-58 F-01: a library's message may be technical, so it is not shown.
    const error = new Error('Some library detail at /srv/app/node_modules/x.js');
    error.status = 400;

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: {
        code: 'BAD_REQUEST',
        message: 'The request could not be processed.',
      },
    });
  });

  it('does not repeat the request body when the JSON is broken (CC-58 F-01)', () => {
    const error = Object.assign(
      new SyntaxError(`Unexpected token 'x', "{"email": x" is not valid JSON`),
      {
        status: 400,
        type: 'entity.parse.failed',
        body: '{"email": x',
      },
    );

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' },
    });
  });

  it('answers a body over the 100 kB limit with 413 PAYLOAD_TOO_LARGE', () => {
    const error = Object.assign(new Error('request entity too large'), {
      status: 413,
      type: 'entity.too.large',
    });

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'The request is too large.' },
    });
  });

  it('never shows a database error code such as Prisma P2002', () => {
    const error = Object.assign(new Error('Unique constraint failed on User_email_key'), {
      code: 'P2002',
    });

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again later.' },
    });
  });
});
