const express = require('express');
const controller = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.listNotifications);
router.get('/unread-count', controller.getUnreadCount);
router.patch('/read-all', controller.markAllRead);
router.delete('/read', controller.clearRead);
router.patch('/:id/read', controller.markRead);

module.exports = router;
