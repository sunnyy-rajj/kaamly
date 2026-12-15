const express = require('express');
const controller = require('../controllers/adminController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/stats', controller.stats);
router.get('/users', controller.listUsers);
router.patch(
  '/users/:id/status',
  validate({ status: { required: true, type: 'enum', values: ['active', 'blocked'], label: 'Status' } }),
  controller.updateUserStatus
);

router.get('/jobs', controller.listJobs);
router.delete('/jobs/:id', controller.removeJob);

router.get('/applications', controller.listApplications);

router.get('/reports', controller.listReports);
router.patch(
  '/reports/:id',
  validate({
    status: { required: true, type: 'enum', values: ['resolved', 'dismissed'], label: 'Status' },
    adminNote: { maxLength: 500, label: 'Admin note' },
    removeJob: { type: 'boolean' },
  }),
  controller.resolveReport
);

router.patch(
  '/employers/:id/verification',
  validate({
    status: { required: true, type: 'enum', values: ['verified', 'rejected'], label: 'Verification status' },
    note: { maxLength: 300, label: 'Note' },
  }),
  controller.setVerification
);

router.get('/activities', controller.listActivities);
router.get('/reviews', controller.listReviews);

router.get('/contact-messages', controller.listContactMessages);
router.patch('/contact-messages/:id/read', controller.markContactMessageRead);

module.exports = router;
