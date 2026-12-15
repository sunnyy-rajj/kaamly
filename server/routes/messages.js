const express = require('express');
const controller = require('../controllers/messageController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('worker', 'employer'));

router.get('/conversations', controller.listConversations);
router.post(
  '/conversations',
  validate({
    jobId: { required: true, type: 'integer', min: 1, label: 'Job' },
    workerId: { type: 'integer', min: 1, label: 'Worker' },
  }),
  controller.openConversation
);
router.get('/conversations/:id', controller.getMessages);
router.post(
  '/conversations/:id/messages',
  validate({ body: { required: true, minLength: 1, maxLength: 2000, label: 'Message' } }),
  controller.sendMessage
);
router.patch('/conversations/:id/read', controller.markConversationRead);

module.exports = router;
