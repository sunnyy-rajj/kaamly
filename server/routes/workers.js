const express = require('express');
const controller = require('../controllers/workerController');
const uploadController = require('../controllers/uploadController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

const profileSchema = {
  fullName: { minLength: 3, maxLength: 60, label: 'Full name' },
  phone: { type: 'phone', label: 'Phone number' },
  age: { type: 'integer', min: 16, max: 80, label: 'Age' },
  city: { maxLength: 60, label: 'City' },
  area: { maxLength: 80, label: 'Area' },
  pincode: { type: 'pincode', label: 'PIN code' },
  preferredArea: { maxLength: 80, label: 'Preferred work area' },
  bio: { maxLength: 600, label: 'About you' },
  experienceYears: { type: 'integer', min: 0, max: 60, label: 'Work experience' },
  expectedSalary: { type: 'number', min: 0, max: 1000000, label: 'Expected salary' },
  salaryPeriod: { type: 'enum', values: ['daily', 'weekly', 'monthly'], label: 'Salary period' },
};

// Employer-facing directory of workers
router.get('/', authenticate, authorize('employer', 'admin'), controller.listWorkers);

router.get('/me', authenticate, authorize('worker'), controller.getMyProfile);
router.put('/me', authenticate, authorize('worker'), validate(profileSchema), controller.updateMyProfile);
router.put(
  '/me/skills',
  authenticate,
  authorize('worker'),
  validate({
    skillIds: { required: true, type: 'array', of: 'integer', minItems: 0, maxItems: 30, label: 'skills' },
  }),
  controller.updateMySkills
);
router.post('/me/avatar', authenticate, authorize('worker'), uploadImage, uploadController.uploadAvatar);
router.get('/me/dashboard', authenticate, authorize('worker'), controller.getDashboard);
router.get('/me/recommended', authenticate, authorize('worker'), controller.getRecommended);

router.get('/:userId', controller.getPublicWorker);

module.exports = router;
