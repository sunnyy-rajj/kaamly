const { db, nowIso, transaction } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { mapApplication, mapJob } = require('../utils/mappers');
const {
  getEmployerBundle,
  calculateEmployerCompletion,
  getRatingSummary,
} = require('../services/profileService');
const { attachSkills } = require('../services/skillService');
const { listReviewsForUser } = require('../services/reviewService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { JOB_SELECT } = require('../services/jobService');

const PROFILE_COLUMNS = {
  businessName: 'business_name',
  contactNumber: 'contact_number',
  address: 'address',
  city: 'city',
  area: 'area',
  pincode: 'pincode',
  description: 'description',
};

const getMyProfile = asyncHandler(async (req, res) => {
  const bundle = await getEmployerBundle(req.user.id);
  if (!bundle) throw ApiError.notFound('Employer profile not found');

  res.json({
    success: true,
    data: {
      ...bundle,
      completion: calculateEmployerCompletion(bundle.user, bundle.profile),
      reviews: await listReviewsForUser(req.user.id, 20),
    },
  });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const values = req.validated;

  await transaction(async () => {
    const userUpdates = [];
    const userParams = [];
    if (values.fullName !== undefined) {
      userUpdates.push('full_name = ?');
      userParams.push(values.fullName);
    }
    if (values.phone !== undefined) {
      userUpdates.push('phone = ?');
      userParams.push(values.phone);
    }
    if (userUpdates.length > 0) {
      userUpdates.push('updated_at = ?');
      userParams.push(nowIso(), req.user.id);
      await db.prepare(`UPDATE users SET ${userUpdates.join(', ')} WHERE id = ?`).run(...userParams);
    }

    const profileUpdates = [];
    const profileParams = [];
    for (const [field, column] of Object.entries(PROFILE_COLUMNS)) {
      if (values[field] !== undefined) {
        profileUpdates.push(`${column} = ?`);
        profileParams.push(values[field]);
      }
    }
    if (profileUpdates.length > 0) {
      profileUpdates.push('updated_at = ?');
      profileParams.push(nowIso(), req.user.id);
      await db.prepare(
        `UPDATE employer_profiles SET ${profileUpdates.join(', ')} WHERE user_id = ?`
      ).run(...profileParams);
    }
  });

  const bundle = await getEmployerBundle(req.user.id);
  res.json({ success: true, message: 'Business profile saved', data: bundle });
});

const requestVerification = asyncHandler(async (req, res) => {
  const bundle = await getEmployerBundle(req.user.id);
  if (!bundle.profile) throw ApiError.notFound('Employer profile not found');

  if (bundle.profile.verificationStatus === 'verified') {
    throw ApiError.badRequest('Your business is already verified');
  }

  if (!bundle.profile.businessName || !bundle.profile.city || !bundle.profile.address) {
    throw ApiError.badRequest('Add your business name, address and city before requesting verification');
  }

  await db.prepare(
    `UPDATE employer_profiles
     SET verification_status = 'pending', verification_note = NULL, updated_at = ?
     WHERE user_id = ?`
  ).run(nowIso(), req.user.id);

  const admins = await db.prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'").all();
  for (const admin of admins) {
    await createNotification(admin.id, {
      type: 'verification_request',
      title: 'New verification request',
      body: `${bundle.profile.businessName} requested employer verification`,
      link: '/admin/employers',
    });
  }

  await logActivity({
    userId: req.user.id,
    action: 'employer.verification_requested',
    description: `${bundle.profile.businessName} requested verification`,
    entityType: 'employer',
    entityId: req.user.id,
  });

  res.json({ success: true, message: 'Verification requested. Our team will review it shortly.' });
});

const getDashboard = asyncHandler(async (req, res) => {
  const employerId = req.user.id;
  const [
    bundle,
    jobStats,
    applicationStats,
    unreadRow,
    recentApplicationRows,
    recentJobRows,
  ] = await Promise.all([
    getEmployerBundle(employerId),
    db
      .prepare(
        `SELECT
           COUNT(*) AS "totalJobs",
           SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS "activeJobs",
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS "completedJobs",
           SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS "closedJobs"
         FROM jobs WHERE employer_id = ?`
      )
      .get(employerId),
    db
      .prepare(
        `SELECT
           COUNT(*) AS "totalApplications",
           SUM(CASE WHEN a.status = 'pending' THEN 1 ELSE 0 END) AS pending,
           SUM(CASE WHEN a.status = 'accepted' THEN 1 ELSE 0 END) AS accepted,
           SUM(CASE WHEN a.status = 'rejected' THEN 1 ELSE 0 END) AS rejected
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE j.employer_id = ? AND a.status != 'withdrawn'`
      )
      .get(employerId),
    db.prepare('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0').get(employerId),
    db
      .prepare(
        `SELECT a.*, u.full_name AS worker_name, u.email AS worker_email, u.phone AS worker_phone,
                u.avatar_url AS worker_avatar, wp.city AS worker_city, wp.area AS worker_area,
                wp.experience_years AS worker_experience, wp.expected_salary AS worker_expected_salary,
                wp.salary_period AS worker_salary_period,
                j.title AS job_title, j.category AS job_category, j.location_city AS job_city,
                j.location_area AS job_area, j.salary_amount AS job_salary_amount,
                j.salary_period AS job_salary_period, j.status AS job_status, j.employer_id AS job_employer_id,
                ep.business_name, ep.verification_status
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN users u ON u.id = a.worker_id
         LEFT JOIN worker_profiles wp ON wp.user_id = u.id
         LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
         WHERE j.employer_id = ? AND a.status != 'withdrawn'
         ORDER BY a.created_at DESC
         LIMIT 6`
      )
      .all(employerId),
    db.prepare(`${JOB_SELECT} WHERE j.employer_id = ? ORDER BY j.created_at DESC LIMIT 5`).all(employerId),
  ]);

  const unreadNotifications = unreadRow.total;
  const recentApplications = recentApplicationRows.map(mapApplication);
  const recentJobs = (await attachSkills(recentJobRows)).map((row) => mapJob(row, row.skills));

  res.json({
    success: true,
    data: {
      user: bundle.user,
      profile: bundle.profile,
      completion: calculateEmployerCompletion(bundle.user, bundle.profile),
      rating: bundle.rating,
      stats: {
        totalJobs: Number(jobStats.totalJobs) || 0,
        activeJobs: Number(jobStats.activeJobs) || 0,
        completedJobs: Number(jobStats.completedJobs) || 0,
        closedJobs: Number(jobStats.closedJobs) || 0,
        totalApplications: Number(applicationStats.totalApplications) || 0,
        pendingApplications: Number(applicationStats.pending) || 0,
        acceptedWorkers: Number(applicationStats.accepted) || 0,
        rejectedApplications: Number(applicationStats.rejected) || 0,
        unreadNotifications: Number(unreadNotifications) || 0,
      },
      recentApplications,
      recentJobs,
    },
  });
});

const getPublicEmployer = asyncHandler(async (req, res) => {
  const userId = Number(req.params.userId);
  const bundle = await getEmployerBundle(userId);
  if (!bundle || bundle.user.role !== 'employer') throw ApiError.notFound('Employer not found');

  const [openJobRows, rating, reviews] = await Promise.all([
    db.prepare(`${JOB_SELECT} WHERE j.employer_id = ? AND j.status = 'open' ORDER BY j.created_at DESC LIMIT 10`).all(userId),
    getRatingSummary(userId),
    listReviewsForUser(userId, 10),
  ]);
  const openJobs = (await attachSkills(openJobRows)).map((row) => mapJob(row, row.skills));

  res.json({
    success: true,
    data: {
      user: { ...bundle.user, email: undefined },
      profile: bundle.profile,
      rating,
      jobCounts: bundle.jobCounts,
      openJobs,
      reviews,
    },
  });
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  requestVerification,
  getDashboard,
  getPublicEmployer,
};
