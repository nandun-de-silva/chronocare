// HTTP only for the logged-in user's in-app notifications (CC-53, api.md 10).
// The user ID always comes from the session (req.user.userId), never from the request.
const { httpError } = require('../lib/http-error');
const notifications = require('../services/notification.service');
const { notificationIdParam, notificationListQuery } = require('../schemas/notifications.schema');

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const notFound = () => httpError(404, 'NOT_FOUND', 'Notification not found.');

// GET /api/notifications?page=1
const list = handle(async (req, res) => {
  const parsed = notificationListQuery.safeParse(req.query);
  if (!parsed.success) {
    throw httpError(400, 'VALIDATION_ERROR', 'Check the page number.');
  }
  res.json(await notifications.listOwn(req.user.userId, parsed.data));
});

// GET /api/notifications/unread-count
const unreadCount = handle(async (req, res) => {
  res.json(await notifications.unreadCount(req.user.userId));
});

// PATCH /api/notifications/:notificationId/read
// Someone else's notification gets the same 404 as one that does not exist.
const markRead = handle(async (req, res) => {
  const id = notificationIdParam.safeParse(req.params.notificationId);
  if (!id.success) throw notFound();
  if (!(await notifications.markRead(req.user.userId, id.data))) throw notFound();
  res.json({ id: id.data, read: true });
});

// POST /api/notifications/read-all
const markAllRead = handle(async (req, res) => {
  res.json(await notifications.markAllRead(req.user.userId));
});

module.exports = { list, unreadCount, markRead, markAllRead };
