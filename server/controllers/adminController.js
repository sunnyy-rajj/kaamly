const { db, nowIso } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { mapJob, mapApplication, mapReport } = require('../utils/mappers');
const { getAdminStats } = require('../services/statsService');
const { attachSkills } = require('../services/skillService');
const { JOB_SELECT, JOB_FROM } = require('../services/jobService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { REVIEW_SELECT } = require('../services/reviewService');

const stats = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await getAdminStats() });
});

/** All workers / employers with moderation counts. */
const listUsers = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 15, maxLimit: 100 });
  const clauses = ["u.role != 'admin'"];
  const params = [];

  if (req.query.role && ['worker', 'employer'].includes(req.query.role)) {
    clauses.push('u.role = ?');
    params.push(req.query.role);
  }

  if (req.query.status && ['active', 'blocked'].includes(req.query.status)) {
    clauses.push('u.status = ?');
    params.push(req.query.status);
  }

  if (req.query.q) {
    clauses.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
    const like = `%${req.query.q}%`;
    params.push(like, like, like);
  }

  if (req.query.verification && ['unverified', 'pending', 'verified', 'rejected'].includes(req.query.verification)) {
    clauses.push('ep.verification_status = ?');
    params.push(req.query.verification);
  }

  const where = `WHERE ${clauses.join(' AND ')}`;

  const [rows, totalRow] = await Promise.all([
    db
      .prepare(
        `SELECT u.id, u.email, u.role, u.full_name, u.phone, u.avatar_url, u.status, u.created_at,
                ep.business_name, ep.city AS employer_city, ep.verification_status,
                wp.city AS worker_city, wp.area AS worker_area,
                (SELECT COUNT(*) FROM applications a WHERE a.worker_id = u.id) AS applications_count,
                (SELECT COUNT(*) FROM jobs j WHERE j.employer_id = u.id) AS jobs_count
         FROM users u
         LEFT JOIN employer_profiles ep ON ep.user_id = u.id
         LEFT JOIN worker_profiles wp ON wp.user_id = u.id
         ${where}
         ORDER BY u.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, pagination.limit, pagination.offset),
    db
      .prepare(
        `SELECT COUNT(*) AS total FROM users u
         LEFT JOIN employer_profiles ep ON ep.user_id = u.id
         ${where}`
      )
      .get(...params),
  ]);

  const total = totalRow.total;

  const users = rows.map((row) => ({
    id: row.id,
    email: row.email,
    role: row.role,
    fullName: row.full_name,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    status: row.status,
    createdAt: row.created_at,
    city: row.employer_city || row.worker_city,
    area: row.worker_area,
    businessName: row.business_name,
    verificationStatus: row.verification_status,
    applicationsCount: Number(row.applications_count) || 0,
    jobsCount: Number(row.jobs_count) || 0,
  }));

  res.json({ success: true, data: { users, pagination: buildMeta(pagination, total) } });
});

/** Block or unblock an account. */
const updateUserStatus = asyncHandler(async (req, res) => {
  const userId = Number(req.params.id);
  const { status } = req.validated;

  const user = await db.prepare('SELECT id, role, full_name, status FROM users WHERE id = ?').get(userId);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'admin') throw ApiError.forbidden('Admin accounts cannot be blocked');
  if (user.id === req.user.id) throw ApiError.forbidden('You cannot change your own status');

  await db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), userId);

  await createNotification(userId, {
    type: 'account_status',
    title: status === 'blocked' ? 'Account blocked' : 'Account restored',
    body:
      status === 'blocked'
        ? 'Your account was blocked by an administrator. Contact support for help.'
        : 'Your account is active again. Welcome back to KAAMLY.',
    link: '/',
  });

  await logActivity({
    userId: req.user.id,
    action: status === 'blocked' ? 'admin.user_blocked' : 'admin.user_unblocked',
    description: `${user.full_name} was ${status === 'blocked' ? 'blocked' : 'unblocked'} by an admin`,
    entityType: 'user',
    entityId: userId,
  });

  res.json({ success: true, message: `User ${status === 'blocked' ? 'blocked' : 'unblocked'}` });
});

const listJobs = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 15, maxLimit: 100 });
  const clauses = [];
  const params = [];

  if (req.query.status && ['open', 'closed', 'completed'].includes(req.query.status)) {
    clauses.push('j.status = ?');
    params.push(req.query.status);
  }
  if (req.query.category) {
    clauses.push('j.category = ?');
    params.push(req.query.category);
  }
  if (req.query.q) {
    clauses.push('(j.title LIKE ? OR u.full_name LIKE ? OR ep.business_name LIKE ?)');
    const like = `%${req.query.q}%`;
    params.push(like, like, like);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const [rows, totalRow] = await Promise.all([
    db
      .prepare(`${JOB_SELECT} ${where} ORDER BY j.created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pagination.limit, pagination.offset),
    db.prepare(`SELECT COUNT(*) AS total ${JOB_FROM} ${where}`).get(...params),
  ]);

  const jobs = (await attachSkills(rows)).map((row) => mapJob(row, row.skills));

  res.json({ success: true, data: { jobs, pagination: buildMeta(pagination, totalRow.total) } });
});

/** Removes a fake or inappropriate job post. */
const removeJob = asyncHandler(async (req, res) => {
  const jobId = Number(req.params.id);
  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('Job not found');

  await db.prepare(
    "UPDATE reports SET status = 'resolved', admin_note = COALESCE(admin_note, 'Job removed by moderator'), resolved_by = ?, resolved_at = ? WHERE target_job_id = ? AND status = 'pending'"
  ).run(req.user.id, nowIso(), jobId);

  await db.prepare('DELETE FROM jobs WHERE id = ?').run(jobId);

  await createNotification(job.employer_id, {
    type: 'job_removed',
    title: 'Job post removed',
    body: `Your job "${job.title}" was removed by a moderator for violating our guidelines.`,
    link: '/employer/jobs',
  });

  await logActivity({
    userId: req.user.id,
    action: 'admin.job_removed',
    description: `Admin removed the job: ${job.title}`,
    entityType: 'job',
    entityId: jobId,
  });

  res.json({ success: true, message: 'Job removed' });
});

const listApplications = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 15, maxLimit: 100 });
  const clauses = ["a.status != 'withdrawn'"];
  const params = [];

  if (req.query.status && ['pending', 'accepted', 'rejected'].includes(req.query.status)) {
    clauses.push('a.status = ?');
    params.push(req.query.status);
  }
  if (req.query.q) {
    clauses.push('(u.full_name LIKE ? OR j.title LIKE ?)');
    const like = `%${req.query.q}%`;
    params.push(like, like);
  }

  const where = `WHERE ${clauses.join(' AND ')}`;

  const [rows, totalRow] = await Promise.all([
    db
      .prepare(
        `SELECT a.*, j.title AS job_title, j.category AS job_category, j.location_city AS job_city,
                j.location_area AS job_area, j.salary_amount AS job_salary_amount,
                j.salary_period AS job_salary_period, j.status AS job_status, j.employer_id AS job_employer_id,
                ep.business_name, ep.verification_status,
                u.full_name AS worker_name, u.email AS worker_email, u.phone AS worker_phone,
                u.avatar_url AS worker_avatar
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN users u ON u.id = a.worker_id
         LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
         ${where}
         ORDER BY a.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, pagination.limit, pagination.offset),
    db
      .prepare(
        `SELECT COUNT(*) AS total FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN users u ON u.id = a.worker_id
         ${where}`
      )
      .get(...params),
  ]);

  res.json({
    success: true,
    data: { applications: rows.map(mapApplication), pagination: buildMeta(pagination, totalRow.total) },
  });
});

const listReports = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 15, maxLimit: 100 });
  const clauses = [];
  const params = [];

  if (req.query.status && ['pending', 'resolved', 'dismissed'].includes(req.query.status)) {
    clauses.push('r.status = ?');
    params.push(req.query.status);
  }
  if (req.query.targetType && ['job', 'user'].includes(req.query.targetType)) {
    clauses.push('r.target_type = ?');
    params.push(req.query.targetType);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const [rows, totalRow, countRows] = await Promise.all([
    db
      .prepare(
        `SELECT r.*, rep.full_name AS reporter_name, rep.role AS reporter_role,
                j.title AS target_job_title, tu.full_name AS target_user_name
         FROM reports r
         JOIN users rep ON rep.id = r.reporter_id
         LEFT JOIN jobs j ON j.id = r.target_job_id
         LEFT JOIN users tu ON tu.id = r.target_user_id
         ${where}
         ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, pagination.limit, pagination.offset),
    db.prepare(`SELECT COUNT(*) AS total FROM reports r ${where}`).get(...params),
    db.prepare('SELECT status, COUNT(*) AS total FROM reports GROUP BY status').all(),
  ]);

  const counts = countRows.reduce(
    (accumulator, row) => ({ ...accumulator, [row.status]: Number(row.total) }),
    {}
  );

  res.json({
    success: true,
    data: {
      reports: rows.map(mapReport),
      counts: {
        pending: counts.pending || 0,
        resolved: counts.resolved || 0,
        dismissed: counts.dismissed || 0,
      },
      pagination: buildMeta(pagination, totalRow.total),
    },
  });
});

/** Resolve or dismiss a report, optionally removing the reported job. */
const resolveReport = asyncHandler(async (req, res) => {
  const reportId = Number(req.params.id);
  const { status, adminNote, removeJob: shouldRemoveJob } = req.validated;

  const report = await db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId);
  if (!report) throw ApiError.notFound('Report not found');
  if (report.status !== 'pending') throw ApiError.badRequest('This report is already closed');

  await db.prepare(
    'UPDATE reports SET status = ?, admin_note = ?, resolved_by = ?, resolved_at = ? WHERE id = ?'
  ).run(status, adminNote || null, req.user.id, nowIso(), reportId);

  if (shouldRemoveJob && report.target_job_id) {
    const job = await db.prepare('SELECT title FROM jobs WHERE id = ?').get(report.target_job_id);
    await db.prepare('DELETE FROM jobs WHERE id = ?').run(report.target_job_id);
    await logActivity({
      userId: req.user.id,
      action: 'admin.job_removed',
      description: `Admin removed reported job: ${job ? job.title : report.target_job_id}`,
      entityType: 'job',
      entityId: report.target_job_id,
    });
  }

  if (report.target_user_id) {
    await createNotification(report.target_user_id, {
      type: 'report_resolved',
      title: 'Report reviewed',
      body:
        status === 'resolved'
          ? 'A report about your account or job was reviewed and action was taken.'
          : 'A report about your account or job was reviewed and closed.',
      link: '/',
    });
  }

  await logActivity({
    userId: req.user.id,
    action: 'admin.report_resolved',
    description: `Admin marked a report as ${status}`,
    entityType: 'report',
    entityId: reportId,
  });

  res.json({ success: true, message: `Report ${status}` });
});

/** Approve or reject an employer verification request. */
const setVerification = asyncHandler(async (req, res) => {
  const employerId = Number(req.params.id);
  const { status, note } = req.validated;

  const profile = await db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(employerId);
  if (!profile) throw ApiError.notFound('Employer profile not found');

  await db.prepare(
    `UPDATE employer_profiles
     SET verification_status = ?, verification_note = ?, verified_at = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    status,
    note || null,
    status === 'verified' ? nowIso() : null,
    nowIso(),
    employerId
  );

  await createNotification(employerId, {
    type: 'verification_update',
    title: status === 'verified' ? 'Business verified' : 'Verification not approved',
    body:
      status === 'verified'
        ? 'Your business now shows the KAAMLY verified badge on every job post.'
        : note || 'Your verification request was not approved. Please update your business details and try again.',
    link: '/employer/profile',
  });

  await logActivity({
    userId: req.user.id,
    action: 'admin.verification_reviewed',
    description: `Admin marked employer ${profile.business_name || employerId} as ${status}`,
    entityType: 'employer',
    entityId: employerId,
  });

  res.json({ success: true, message: `Employer ${status}` });
});

const listActivities = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);

  const rows = await db
    .prepare(
      `SELECT a.*, u.full_name AS user_name, u.role AS user_role
       FROM activity_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC
       LIMIT ?`
    )
    .all(limit);

  res.json({
    success: true,
    data: {
      activities: rows.map((row) => ({
        id: row.id,
        action: row.action,
        description: row.description,
        entityType: row.entity_type,
        entityId: row.entity_id,
        userName: row.user_name,
        userRole: row.user_role,
        createdAt: row.created_at,
      })),
    },
  });
});

const listReviews = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const rows = await db
    .prepare(`${REVIEW_SELECT} ORDER BY r.created_at DESC LIMIT ?`)
    .all(limit);

  res.json({ success: true, data: { reviews: rows } });
});

/** Support messages submitted from the public Contact page. */
const listContactMessages = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });

  const [rows, totalRow, unreadRow] = await Promise.all([
    db
      .prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT ? OFFSET ?')
      .all(pagination.limit, pagination.offset),
    db.prepare('SELECT COUNT(*) AS total FROM contact_messages').get(),
    db.prepare('SELECT COUNT(*) AS total FROM contact_messages WHERE is_read = 0').get(),
  ]);

  res.json({
    success: true,
    data: {
      messages: rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        subject: row.subject,
        message: row.message,
        isRead: Boolean(row.is_read),
        createdAt: row.created_at,
      })),
      unreadCount: Number(unreadRow.total),
      pagination: buildMeta(pagination, totalRow.total),
    },
  });
});

const markContactMessageRead = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const message = await db.prepare('SELECT id FROM contact_messages WHERE id = ?').get(id);
  if (!message) throw ApiError.notFound('Message not found');

  await db.prepare('UPDATE contact_messages SET is_read = 1 WHERE id = ?').run(id);
  res.json({ success: true, message: 'Marked as read' });
});

module.exports = {
  stats,
  listUsers,
  updateUserStatus,
  listJobs,
  removeJob,
  listApplications,
  listReports,
  resolveReport,
  setVerification,
  listActivities,
  listReviews,
  listContactMessages,
  markContactMessageRead,
};
