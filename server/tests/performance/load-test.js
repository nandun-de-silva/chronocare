import http from 'k6/http';
import { check } from 'k6';
import { Trend } from 'k6/metrics';

const testType = __ENV.TEST_TYPE || 'search';
const fixtures = JSON.parse(open('../../../performance-test-data/fixtures.json'));
const baseUrl = __ENV.BASE_URL || fixtures.baseUrl;
const bookingFlowDuration = new Trend('booking_flow_duration', true);

// Default to 100 users. Override with -e VUS=1 for diagnostic testing.
const virtualUsers = Number(__ENV.VUS || 100);

const validTypes = ['search', 'booking', 'reschedule', 'cancel', 'report'];

if (!validTypes.includes(testType)) {
  throw new Error(`Invalid TEST_TYPE: ${testType}`);
}

if (!Number.isInteger(virtualUsers) || virtualUsers < 1 || virtualUsers > 100) {
  throw new Error('VUS must be a whole number between 1 and 100.');
}

export const options = {
  scenarios: {
    load_test:
      testType === 'search' || testType === 'report'
        ? {
            executor: 'constant-vus',
            vus: testType === 'report' ? Math.min(virtualUsers, 5) : virtualUsers,
            duration: __ENV.DURATION || '1m',
          }
        : {
            executor: 'per-vu-iterations',
            vus: virtualUsers,
            iterations: 1,
            maxDuration: '2m',
          },
  },
  thresholds: {
    // NFR-PERF-01 search 2 s, NFR-PERF-02 changes 3 s, NFR-PERF-04 a 12-month report 5 s.
    http_req_duration: [{ search: 'p(95)<2000', report: 'p(95)<5000' }[testType] || 'p(95)<3000'],
    checks: ['rate>0.95'],
    ...(testType === 'booking' ? { booking_flow_duration: ['p(95)<3000'] } : {}),
  },
};

function authenticatedParams(fixture) {
  return {
    headers: {
      'Content-Type': 'application/json',
      'X-ChronoCare-Request': '1',
      Origin: 'http://localhost:5173',
      Cookie: `cc_session=${fixture.cookie}`,
    },
    tags: {
      operation: testType,
    },
  };
}

export default function () {
  if (testType === 'search') {
    // Each request picks one of the prepared searches (name, specialisation, clinic, dates).
    const queries = fixtures.search.queries || [fixtures.search.endpoint];
    const query = queries[Math.floor(Math.random() * queries.length)];
    const response = http.get(`${baseUrl}${query}`, {
      tags: { operation: 'search' },
    });

    check(response, {
      'search returns HTTP 200': (r) => r.status === 200,
    });

    return;
  }

  if (testType === 'report') {
    // NFR-PERF-04: the appointment report for the last 12 months, grouped by month.
    const response = http.get(`${baseUrl}${fixtures.report.endpoint}`, {
      headers: {
        'X-ChronoCare-Request': '1',
        Origin: 'http://localhost:5173',
        Cookie: `cc_session=${fixtures.report.cookie}`,
      },
      tags: { operation: 'report' },
    });

    check(response, {
      'report returns HTTP 200': (r) => r.status === 200,
    });

    return;
  }

  const index = __VU - 1;

  if (testType === 'booking') {
    const fixture = fixtures.booking[index];

    if (!fixture) {
      throw new Error(`No booking fixture available for VU ${__VU}`);
    }

    const params = authenticatedParams(fixture);
    const bookingStart = Date.now();

    const createResponse = http.post(
      `${baseUrl}/api/appointments`,
      JSON.stringify({
        timeSlotId: fixture.timeSlotId,
        serviceId: fixture.serviceId,
        consultationTypeId: fixture.consultationTypeId,
      }),
      params,
    );

    const created = check(createResponse, {
      'booking creation returns HTTP 201': (r) => r.status === 201,
    });

    if (!created) return;

    let responseData;

    try {
      responseData = JSON.parse(createResponse.body);
    } catch {
      return;
    }

    const appointmentId = responseData?.data?.id;

    if (!appointmentId) return;

    const confirmResponse = http.post(
      `${baseUrl}/api/appointments/${appointmentId}/confirm`,
      JSON.stringify({}),
      params,
    );

    bookingFlowDuration.add(Date.now() - bookingStart);

    check(confirmResponse, {
      'booking confirmation returns HTTP 200': (r) => r.status === 200,
    });

    return;
  }

  if (testType === 'reschedule') {
    const fixture = fixtures.reschedule[index];

    if (!fixture) {
      throw new Error(`No rescheduling fixture available for VU ${__VU}`);
    }

    const response = http.patch(
      `${baseUrl}/api/appointments/${fixture.appointmentId}/reschedule`,
      JSON.stringify({
        newTimeSlotId: fixture.newTimeSlotId,
      }),
      authenticatedParams(fixture),
    );

    check(response, {
      'rescheduling returns HTTP 200': (r) => r.status === 200,
    });

    return;
  }

  if (testType === 'cancel') {
    const fixture = fixtures.cancel[index];

    if (!fixture) {
      throw new Error(`No cancellation fixture available for VU ${__VU}`);
    }

    const response = http.post(
      `${baseUrl}/api/appointments/${fixture.appointmentId}/cancel`,
      JSON.stringify({}),
      authenticatedParams(fixture),
    );

    check(response, {
      'cancellation returns HTTP 200': (r) => r.status === 200,
    });
  }
}
