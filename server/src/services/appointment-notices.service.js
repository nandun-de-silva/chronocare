// Notices about appointments the clinic has changed (CC-45, UC-40; CC-4 FR-NOT-02 to 04,
// FR-NOT-08, FR-NOT-10). Used when an administrator cancels or reassigns an appointment
// before deactivating a doctor (CC-45), a service (CC-46) or a clinic (CC-55).
//
// Since CC-53 this is a thin wrapper around notification.service.js, the one place that
// creates notification rows: each notice is now an in-app notification as well as an
// email copy (FR-NOT-09, FR-NOT-11).
// 1. Inside the change's transaction, addNotices() writes the rows. If the change rolls
//    back, so do the rows.
// 2. After the commit, sendNoticesLater() starts the email sender. A failed email is
//    recorded as FAILED and never undoes the change (FR-NOT-10).
// Emails never contain medical details (CC-9 PRV-06, CC-4 FR-NOT-12).
const notifications = require('./notification.service');

const { when } = notifications;

// notices: [{ user: { id, ... }, type, title, message, appointmentId }]
// Returns the notices with the id of their email row.
async function addNotices(tx, notices) {
  const saved = [];
  for (const notice of notices) {
    const { emailId } = await notifications.notify(tx, notice);
    saved.push({ ...notice, notificationId: emailId });
  }
  return saved;
}

// After the commit, never throws.
function sendNoticesLater() {
  notifications.deliverSoon();
}

module.exports = { when, addNotices, sendNoticesLater };
