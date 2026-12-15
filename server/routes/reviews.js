const express = require('express');
const controller = require('../controllers/reviewController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorize('worker', 'employer'),
  validate({
    jobId: { required: true, type: 'integer', min: 1, label: 'Job' },
    workerId: { type: 'integer', min: 1, label: 'Worker' },
    rating: { required: true, type: 'integer', min: 1, max: 5, label: 'Rating' },
    comment: { maxLength: 600, label: 'Review' },
  }),
  controller.createReview
);

router.get('/me', authenticate, authorize('worker', 'employer'), controller.getMyReviews);
router.get('/reviewable', authenticate, authorize('worker', 'employer'), controller.getReviewableJobs);
router.get('/user/:userId', controller.getUserReviews);

module.exports = router;
