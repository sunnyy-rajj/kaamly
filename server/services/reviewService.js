const { db } = require('../database');
const { mapReview } = require('../utils/mappers');

const REVIEW_SELECT = `SELECT r.*,
    j.title AS job_title,
    rev.full_name AS reviewer_name,
    ree.full_name AS reviewee_name
  FROM reviews r
  JOIN jobs j ON j.id = r.job_id
  JOIN users rev ON rev.id = r.reviewer_id
  JOIN users ree ON ree.id = r.reviewee_id`;

/** Reviews received by a user, newest first. */
async function listReviewsForUser(userId, limit = 20) {
  const rows = await db
    .prepare(`${REVIEW_SELECT} WHERE r.reviewee_id = ? ORDER BY r.created_at DESC LIMIT ?`)
    .all(userId, limit);
  return rows.map(mapReview);
}

/** Reviews written by a user, newest first. */
async function listReviewsByUser(userId, limit = 20) {
  const rows = await db
    .prepare(`${REVIEW_SELECT} WHERE r.reviewer_id = ? ORDER BY r.created_at DESC LIMIT ?`)
    .all(userId, limit);
  return rows.map(mapReview);
}

/**
 * A review is allowed only on a completed job, between the employer and a
 * worker whose application was accepted.
 */
async function canReviewJob({ reviewerId, reviewerRole, job, workerId }) {
  if (!job || job.status !== 'completed') {
    return { allowed: false, message: 'Reviews open after the job is marked as completed' };
  }

  if (reviewerRole === 'worker') {
    if (job.employer_id === reviewerId) return { allowed: false, message: 'You cannot review your own job' };
    const accepted = await db
      .prepare(
        "SELECT id FROM applications WHERE job_id = ? AND worker_id = ? AND status = 'accepted'"
      )
      .get(job.id, reviewerId);
    if (!accepted) {
      return { allowed: false, message: 'Only workers whose application was accepted can review this employer' };
    }
    return { allowed: true, revieweeId: job.employer_id };
  }

  if (reviewerRole === 'employer') {
    if (job.employer_id !== reviewerId) return { allowed: false, message: 'This is not your job' };
    if (!workerId) return { allowed: false, message: 'Select the worker you want to review' };
    const accepted = await db
      .prepare("SELECT id FROM applications WHERE job_id = ? AND worker_id = ? AND status = 'accepted'")
      .get(job.id, workerId);
    if (!accepted) {
      return { allowed: false, message: 'You can only review workers you accepted for this job' };
    }
    return { allowed: true, revieweeId: workerId };
  }

  return { allowed: false, message: 'Reviews are not available for this account' };
}

module.exports = { listReviewsForUser, listReviewsByUser, canReviewJob, REVIEW_SELECT };
