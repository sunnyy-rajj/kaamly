const express = require('express');
const controller = require('../controllers/reportController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize('worker', 'employer'),
  validate({
    targetType: { required: true, type: 'enum', values: ['job', 'user'], label: 'Report type' },
    targetId: { required: true, type: 'integer', min: 1, label: 'Reported item' },
    reason: { required: true, minLength: 3, maxLength: 120, label: 'Reason' },
    details: { maxLength: 600, label: 'Details' },
  }),
  controller.createReport
);

router.get('/mine', authenticate, authorize('worker', 'employer'), controller.listMyReports);

module.exports = router;
