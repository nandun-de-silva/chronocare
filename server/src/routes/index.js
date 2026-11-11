// The list of API sections. Each feature adds one line here, for example:
//   router.use('/auth', require('./auth.routes'));                  (CC-32, CC-33)
//   router.use('/availability', require('./availability.routes'));  (CC-35)
const { Router } = require('express');

const router = Router();

router.use('/health', require('./health.routes'));
router.use('/auth', require('./auth.routes'));
router.use('/privacy-notice', require('./privacy.routes'));

module.exports = router;
