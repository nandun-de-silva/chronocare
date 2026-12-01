// The one place the doctor screens name the "mark as Completed" API (CC-106, FR-DOC-04).
// The route comes from CC-62: POST /api/appointments/:appointmentId/complete (api.md).
export const completeAppointmentPath = (appointmentId) => `/appointments/${appointmentId}/complete`;
