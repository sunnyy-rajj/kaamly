const express = require('express');
const controller = require('../controllers/applicationController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize('worker'),
  validate({
    jobId: { required: true, type: 'integer', min: 1, label: 'Job' },
    coverNote: { maxLength: 500, label: 'Message to employer' },
  }),
  controller.applyToJob
);

router.get('/mine', authenticate, authorize('worker'), controller.listMyApplications);

router.patch('/:id/withdraw', authenticate, authorize('worker'), controller.withdrawApplication);

router.patch(
  '/:id/status',
  authenticate,
  authorize('employer', 'admin'),
  validate({
    status: { required: true, type: 'enum', values: ['accepted', 'rejected'], label: 'Status' },
  }),
  controller.updateApplicationStatus
);

router.get('/:id', authenticate, controller.getApplication);

module.exports = router;
