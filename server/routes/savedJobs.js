const express = require('express');
const controller = require('../controllers/savedJobController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorize('worker'));

router.get('/', controller.listSavedJobs);
router.post(
  '/',
  validate({ jobId: { required: true, type: 'integer', min: 1, label: 'Job' } }),
  controller.saveJob
);
router.delete('/:jobId', controller.removeSavedJob);

module.exports = router;
