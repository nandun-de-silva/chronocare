// The one place the doctor screens name the "mark as Completed" API (CC-106, FR-DOC-04).
// It is the route PR #90 (CC-62) adds today. The #90 review asks for the api.md path
// POST /api/appointments/:appointmentId/complete instead, so re-check this line after #90
// merges. The server-side role test keeps its copy in COMPLETE_URL
// (server/tests/doctor-appointment-notes.test.js).
export const completeAppointmentPath = (appointmentId) =>
  `/doctors/me/appointments/${appointmentId}/complete`;
