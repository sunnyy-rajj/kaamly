const { db, nowIso, transaction } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { mapApplication, mapNotification, mapUser } = require('../utils/mappers');
const { getWorkerBundle, getRatingSummary, calculateWorkerCompletion } = require('../services/profileService');
const { getWorkerSkills } = require('../services/skillService');
const { getRecommendedJobs } = require('../services/matchingService');
const { listReviewsForUser } = require('../services/reviewService');
const { logActivity } = require('../services/activityService');

const getMyProfile = asyncHandler(async (req, res) => {
  const bundle = await getWorkerBundle(req.user.id);
  if (!bundle) throw ApiError.notFound('Worker profile not found');
  res.json({ success: true, data: bundle });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const values = req.validated;
  const profileFields = [
    'age',
    'city',
    'area',
    'pincode',
    'preferredArea',
    'bio',
    'experienceYears',
    'expectedSalary',
    'salaryPeriod',
  ];

  const columnMap = {
    age: 'age',
    city: 'city',
    area: 'area',
    pincode: 'pincode',
    preferredArea: 'preferred_area',
    bio: 'bio',
    experienceYears: 'experience_years',
    expectedSalary: 'expected_salary',
    salaryPeriod: 'salary_period',
  };

  await transaction(async () => {
    // Account level fields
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

    // Profile level fields
    const profileUpdates = [];
    const profileParams = [];
    for (const field of profileFields) {
      if (values[field] !== undefined) {
        profileUpdates.push(`${columnMap[field]} = ?`);
        profileParams.push(values[field]);
      }
    }

    if (profileUpdates.length > 0) {
      profileUpdates.push('updated_at = ?');
      profileParams.push(nowIso(), req.user.id);
      await db.prepare(
        `UPDATE worker_profiles SET ${profileUpdates.join(', ')} WHERE user_id = ?`
      ).run(...profileParams);
    }
  });

  const bundle = await getWorkerBundle(req.user.id);
  res.json({ success: true, message: 'Profile saved', data: bundle });
});

const updateMySkills = asyncHandler(async (req, res) => {
  const skillIds = req.validated.skillIds || [];

  const profile = await db.prepare('SELECT id FROM worker_profiles WHERE user_id = ?').get(req.user.id);
  if (!profile) throw ApiError.notFound('Worker profile not found');

  if (skillIds.length > 0) {
    const placeholders = skillIds.map(() => '?').join(',');
    const found = await db
      .prepare(`SELECT id FROM skills WHERE id IN (${placeholders})`)
      .all(...skillIds);
    if (found.length !== skillIds.length) {
      throw ApiError.badRequest('One or more selected skills are not valid');
    }
  }

  await transaction(async () => {
    await db.prepare('DELETE FROM worker_skills WHERE worker_id = ?').run(profile.id);
    const insert = db.prepare(
      'INSERT INTO worker_skills (worker_id, skill_id) VALUES (?, ?)'
    );
    for (const skillId of skillIds) await insert.run(profile.id, skillId);
  });

  await logActivity({
    userId: req.user.id,
    action: 'worker.skills_updated',
    description: `${req.user.fullName} updated their skills`,
    entityType: 'worker',
    entityId: req.user.id,
  });

  res.json({
    success: true,
    message: 'Skills updated',
    data: { skills: await getWorkerSkills(req.user.id) },
  });
});

const getPublicWorker = asyncHandler(async (req, res) => {
  const userId = Number(req.params.userId);
  const row = await db
    .prepare(
      "SELECT id, full_name, avatar_url, phone, created_at FROM users WHERE id = ? AND role = 'worker'"
    )
    .get(userId);

  if (!row) throw ApiError.notFound('Worker not found');

  const [bundle, reviews] = await Promise.all([
    getWorkerBundle(userId),
    listReviewsForUser(userId, 10),
  ]);
  res.json({
    success: true,
    data: {
      user: {
        id: row.id,
        fullName: row.full_name,
        avatarUrl: row.avatar_url,
        phone: row.phone,
        memberSince: row.created_at,
      },
      profile: bundle.profile,
      skills: bundle.skills,
      rating: bundle.rating,
      completion: bundle.completion,
      reviews,
    },
  });
});

const getDashboard = asyncHandler(async (req, res) => {
  const workerId = req.user.id;

  const [
    bundle,
    stats,
    savedRow,
    unreadRow,
    recentApplicationRows,
    recentNotificationRows,
    recommendedJobs,
  ] = await Promise.all([
    getWorkerBundle(workerId),
    db
      .prepare(
        `SELECT
           COUNT(*) AS "totalApplications",
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
           SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted,
           SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
         FROM applications WHERE worker_id = ? AND status != 'withdrawn'`
      )
      .get(workerId),
    db.prepare('SELECT COUNT(*) AS total FROM saved_jobs WHERE worker_id = ?').get(workerId),
    db.prepare('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0').get(workerId),
    db
      .prepare(
        `SELECT a.*, j.title AS job_title, j.category AS job_category, j.location_city AS job_city,
                j.location_area AS job_area, j.salary_amount AS job_salary_amount,
                j.salary_period AS job_salary_period, j.status AS job_status,
                j.employer_id AS job_employer_id, ep.business_name, ep.verification_status
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
         WHERE a.worker_id = ?
         ORDER BY a.created_at DESC
         LIMIT 5`
      )
      .all(workerId),
    db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 5')
      .all(workerId),
    getRecommendedJobs(workerId, 6),
  ]);

  const savedJobs = savedRow.total;
  const unreadNotifications = unreadRow.total;
  const recentApplications = recentApplicationRows.map(mapApplication);
  const recentNotifications = recentNotificationRows.map(mapNotification);

  res.json({
    success: true,
    data: {
      user: bundle.user,
      profile: bundle.profile,
      completion: bundle.completion,
      rating: bundle.rating,
      stats: {
        totalApplications: Number(stats.totalApplications) || 0,
        pending: Number(stats.pending) || 0,
        accepted: Number(stats.accepted) || 0,
        rejected: Number(stats.rejected) || 0,
        savedJobs: Number(savedJobs) || 0,
        unreadNotifications: Number(unreadNotifications) || 0,
      },
      recommendedJobs,
      recentApplications,
      recentNotifications,
    },
  });
});

const getRecommended = asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 20);
  res.json({ success: true, data: { jobs: await getRecommendedJobs(req.user.id, limit) } });
});

/** Lightweight public directory of workers for employers browsing talent. */
const listWorkers = asyncHandler(async (req, res) => {
  const { city, skill, q } = req.query;
  const limit = Math.min(Number(req.query.limit) || 12, 40);

  const clauses = ["u.role = 'worker'", "u.status = 'active'"];
  const params = [];

  if (city) {
    clauses.push('LOWER(COALESCE(wp.city, \'\')) LIKE ?');
    params.push(`%${String(city).toLowerCase()}%`);
  }
  if (q) {
    clauses.push('u.full_name LIKE ?');
    params.push(`%${q}%`);
  }
  if (skill) {
    clauses.push(
      'EXISTS (SELECT 1 FROM worker_skills ws JOIN skills s ON s.id = ws.skill_id WHERE ws.worker_id = wp.id AND s.name LIKE ?)'
    );
    params.push(`%${skill}%`);
  }

  const rows = await db
    .prepare(
      `SELECT u.id, u.full_name, u.avatar_url, wp.city, wp.area, wp.experience_years,
              wp.expected_salary, wp.salary_period
       FROM users u
       JOIN worker_profiles wp ON wp.user_id = u.id
       WHERE ${clauses.join(' AND ')}
       ORDER BY u.created_at DESC
       LIMIT ?`
    )
    .all(...params, limit);

  const workers = await Promise.all(
    rows.map(async (row) => {
      const [skills, rating] = await Promise.all([
        getWorkerSkills(row.id),
        getRatingSummary(row.id),
      ]);
      return {
        id: row.id,
        fullName: row.full_name,
        avatarUrl: row.avatar_url,
        city: row.city,
        area: row.area,
        experienceYears: row.experience_years,
        expectedSalary: row.expected_salary,
        salaryPeriod: row.salary_period,
        skills: skills.map((s) => s.name),
        rating,
      };
    })
  );

  res.json({ success: true, data: { workers } });
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  updateMySkills,
  getPublicWorker,
  getDashboard,
  getRecommended,
  listWorkers,
};
