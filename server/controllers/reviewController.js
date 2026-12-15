const { db } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { mapReview } = require('../utils/mappers');
const {
  listReviewsForUser,
  listReviewsByUser,
  canReviewJob,
  REVIEW_SELECT,
} = require('../services/reviewService');
const { getRatingSummary } = require('../services/profileService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

/** Creates a review for a completed job. */
const createReview = asyncHandler(async (req, res) => {
  const { jobId, workerId, rating, comment } = req.validated;

  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('This job could not be found');

  const eligibility = await canReviewJob({
    reviewerId: req.user.id,
    reviewerRole: req.user.role,
    job,
    workerId,
  });

  if (!eligibility.allowed) throw ApiError.badRequest(eligibility.message);

  const existing = await db
    .prepare('SELECT id FROM reviews WHERE job_id = ? AND reviewer_id = ? AND reviewee_id = ?')
    .get(jobId, req.user.id, eligibility.revieweeId);

  if (existing) throw ApiError.conflict('You have already reviewed this person for this job');

  const result = await db
    .prepare(
      'INSERT INTO reviews (job_id, reviewer_id, reviewee_id, rating, comment) VALUES (?, ?, ?, ?, ?)'
    )
    .run(jobId, req.user.id, eligibility.revieweeId, rating, comment || null);

  await createNotification(eligibility.revieweeId, {
    type: 'review_received',
    title: 'New review received',
    body: `${req.user.fullName} rated you ${rating}/5 for ${job.title}`,
    link: req.user.role === 'worker' ? '/employer/profile' : '/worker/profile',
  });

  await logActivity({
    userId: req.user.id,
    action: 'review.created',
    description: `${req.user.fullName} reviewed a ${req.user.role === 'worker' ? 'employer' : 'worker'}`,
    entityType: 'review',
    entityId: Number(result.lastInsertRowid),
  });

  const row = await db.prepare(`${REVIEW_SELECT} WHERE r.id = ?`).get(Number(result.lastInsertRowid));

  res.status(201).json({
    success: true,
    message: 'Thank you for your review',
    data: { review: mapReview(row) },
  });
});

/** Reviews received and written by the signed-in user. */
const getMyReviews = asyncHandler(async (req, res) => {
  const [received, given, rating] = await Promise.all([
    listReviewsForUser(req.user.id, 30),
    listReviewsByUser(req.user.id, 30),
    getRatingSummary(req.user.id),
  ]);

  res.json({
    success: true,
    data: {
      received,
      given,
      rating,
    },
  });
});

/** Public reviews for a user, plus the average. */
const getUserReviews = asyncHandler(async (req, res) => {
  const userId = Number(req.params.userId);
  const user = await db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!user) throw ApiError.notFound('User not found');

  const [reviews, rating] = await Promise.all([
    listReviewsForUser(userId, 30),
    getRatingSummary(userId),
  ]);

  res.json({
    success: true,
    data: {
      reviews,
      rating,
    },
  });
});

/**
 * Completed jobs where the signed-in user can still leave a review.
 * Used by the "Leave a review" section on applications / applicants pages.
 */
const getReviewableJobs = asyncHandler(async (req, res) => {
  if (req.user.role === 'worker') {
    const rows = await db
      .prepare(
        `SELECT j.id, j.title, j.category, j.location_city AS city, j.location_area AS area,
                u.full_name AS employer_name, ep.business_name
         FROM jobs j
         JOIN applications a ON a.job_id = j.id
         JOIN users u ON u.id = j.employer_id
         LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
         WHERE j.status = 'completed'
           AND a.worker_id = ?
           AND a.status = 'accepted'
           AND NOT EXISTS (
             SELECT 1 FROM reviews r WHERE r.job_id = j.id AND r.reviewer_id = ?
           )
         ORDER BY j.updated_at DESC`
      )
      .all(req.user.id, req.user.id);

    return res.json({
      success: true,
      data: {
        jobs: rows.map((row) => ({
          id: row.id,
          title: row.title,
          category: row.category,
          city: row.city,
          area: row.area,
          employerName: row.business_name || row.employer_name,
        })),
      },
    });
  }

  const rows = await db
    .prepare(
      `SELECT DISTINCT j.id, j.title, j.category, j.location_city AS city,
              a.worker_id, u.full_name AS worker_name
       FROM jobs j
       JOIN applications a ON a.job_id = j.id
       JOIN users u ON u.id = a.worker_id
       WHERE j.status = 'completed'
         AND j.employer_id = ?
         AND a.status = 'accepted'
         AND NOT EXISTS (
           SELECT 1 FROM reviews r WHERE r.job_id = j.id AND r.reviewer_id = ?
         )
       ORDER BY j.updated_at DESC`
    )
    .all(req.user.id, req.user.id);

  res.json({
    success: true,
    data: {
      workers: rows.map((row) => ({
        jobId: row.id,
        jobTitle: row.title,
        workerId: row.worker_id,
        workerName: row.worker_name,
      })),
    },
  });
});

module.exports = { createReview, getMyReviews, getUserReviews, getReviewableJobs };
