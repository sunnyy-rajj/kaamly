const express = require('express');
const controller = require('../controllers/jobController');
const { validate } = require('../utils/validate');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { CATEGORY_NAMES } = require('../config/constants');

const router = express.Router();

const jobSchema = {
  title: { required: true, minLength: 4, maxLength: 100, label: 'Job title' },
  description: { required: true, minLength: 20, maxLength: 2000, label: 'Job description' },
  category: { required: true, type: 'enum', values: CATEGORY_NAMES, label: 'Job category' },
  salaryAmount: { required: true, type: 'number', min: 1, max: 1000000, label: 'Salary' },
  salaryPeriod: {
    required: true,
    type: 'enum',
    values: ['daily', 'weekly', 'monthly', 'fixed'],
    label: 'Salary period',
  },
  city: { required: true, maxLength: 60, label: 'Work city' },
  area: { maxLength: 80, label: 'Work area' },
  pincode: { type: 'pincode', label: 'PIN code' },
  workersRequired: { type: 'integer', min: 1, max: 500, label: 'Workers required' },
  duration: { maxLength: 60, label: 'Work duration' },
  joiningDate: { type: 'date', label: 'Joining date' },
  skillIds: { type: 'array', of: 'integer', minItems: 0, maxItems: 20, label: 'skills' },
};

const updateJobSchema = {
  title: { minLength: 4, maxLength: 100, label: 'Job title' },
  description: { minLength: 20, maxLength: 2000, label: 'Job description' },
  category: { type: 'enum', values: CATEGORY_NAMES, label: 'Job category' },
  salaryAmount: { type: 'number', min: 1, max: 1000000, label: 'Salary' },
  salaryPeriod: {
    type: 'enum',
    values: ['daily', 'weekly', 'monthly', 'fixed'],
    label: 'Salary period',
  },
  city: { maxLength: 60, label: 'Work city' },
  area: { maxLength: 80, label: 'Work area' },
  pincode: { type: 'pincode', label: 'PIN code' },
  workersRequired: { type: 'integer', min: 1, max: 500, label: 'Workers required' },
  duration: { maxLength: 60, label: 'Work duration' },
  joiningDate: { type: 'date', label: 'Joining date' },
  skillIds: { type: 'array', of: 'integer', minItems: 0, maxItems: 20, label: 'skills' },
};

router.get('/', optionalAuth, controller.searchJobs);
router.get('/mine', authenticate, authorize('employer'), controller.listMyJobs);
router.get('/:id', optionalAuth, controller.getJob);
router.get('/:id/applicants', authenticate, authorize('employer', 'admin'), controller.listApplicants);

router.post('/', authenticate, authorize('employer'), validate(jobSchema), controller.createJob);
router.put('/:id', authenticate, authorize('employer', 'admin'), validate(updateJobSchema), controller.updateJob);
router.patch(
  '/:id/status',
  authenticate,
  authorize('employer', 'admin'),
  validate({ status: { required: true, type: 'enum', values: ['open', 'closed', 'completed'], label: 'Status' } }),
  controller.updateJobStatus
);
router.delete('/:id', authenticate, authorize('employer', 'admin'), controller.deleteJob);

module.exports = router;
