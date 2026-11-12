// HTTP only: send the current privacy notice so the patient can read it before agreeing.
const { getCurrentNotice } = require('../services/privacy.service');

async function current(req, res, next) {
  try {
    const notice = await getCurrentNotice();
    if (!notice) {
      // Registration cannot work without a notice; the error handler logs it and
      // shows the user a safe message.
      throw new Error('No privacy notice in the database. Run the seed script.');
    }
    res.json({ version: notice.version, content: notice.content, effectiveAt: notice.effectiveAt });
  } catch (err) {
    next(err);
  }
}

module.exports = { current };
