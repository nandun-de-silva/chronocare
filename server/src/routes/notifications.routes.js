// The logged-in user's in-app notifications (CC-53, api.md 10; CC-4 FR-NOT-09).
// Mounted on the protected router, so requireAuth has already run. Every role has a list.
const { Router } = require('express');

const controller = require('../controllers/notifications.controller');

const router = Router();

router.get('/', controller.list);
router.get('/unread-count', controller.unreadCount);
router.patch('/:notificationId/read', controller.markRead);
router.post('/read-all', controller.markAllRead);

module.exports = router;
