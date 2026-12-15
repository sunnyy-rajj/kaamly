const { db, nowIso } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { mapApplication } = require('../utils/mappers');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { getWorkerSkills } = require('../services/skillService');

const APPLICATION_SELECT = `SELECT a.*,
    j.title AS job_title, j.category AS job_category, j.location_city AS job_city,
    j.location_area AS job_area, j.salary_amount AS job_salary_amount,
    j.salary_period AS job_salary_period, j.status AS job_status, j.employer_id AS job_employer_id,
    ep.business_name, ep.verification_status,
    u.full_name AS worker_name, u.email AS worker_email, u.phone AS worker_phone,
    u.avatar_url AS worker_avatar,
    wp.city AS worker_city, wp.area AS worker_area, wp.experience_years AS worker_experience,
    wp.expected_salary AS worker_expected_salary, wp.salary_period AS worker_salary_period
  FROM applications a
  JOIN jobs j ON j.id = a.job_id
  JOIN users u ON u.id = a.worker_id
  LEFT JOIN worker_profiles wp ON wp.user_id = u.id
  LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id`;

/** Worker applies to an open job. */
const applyToJob = asyncHandler(async (req, res) => {
  const { jobId, coverNote } = req.validated;

  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('This job could not be found');
  if (job.status !== 'open') throw ApiError.badRequest('This job is no longer accepting applications');
  if (job.employer_id === req.user.id) throw ApiError.forbidden('You cannot apply to your own job');

  const existing = await db
    .prepare('SELECT * FROM applications WHERE job_id = ? AND worker_id = ?')
    .get(jobId, req.user.id);

  if (existing && existing.status !== 'withdrawn') {
    throw ApiError.conflict('You have already applied for this job');
  }

  let applicationId;
  if (existing) {
    // Re-apply after withdrawing: reuse the row so the unique constraint holds.
    await db.prepare(
      "UPDATE applications SET status = 'pending', cover_note = ?, updated_at = ? WHERE id = ?"
    ).run(coverNote || null, nowIso(), existing.id);
    applicationId = existing.id;
  } else {
    const result = await db
      .prepare(
        'INSERT INTO applications (job_id, worker_id, cover_note) VALUES (?, ?, ?)'
      )
      .run(jobId, req.user.id, coverNote || null);
    applicationId = Number(result.lastInsertRowid);
  }

  await createNotification(job.employer_id, {
    type: 'application_received',
    title: 'New application received',
    body: `${req.user.fullName} applied for ${job.title}`,
    link: `/employer/jobs/${job.id}/applicants`,
  });

  await logActivity({
    userId: req.user.id,
    action: 'application.created',
    description: `${req.user.fullName} applied for ${job.title}`,
    entityType: 'application',
    entityId: applicationId,
  });

  const row = await db
    .prepare(`${APPLICATION_SELECT} WHERE a.id = ?`)
    .get(applicationId);

  res.status(201).json({
    success: true,
    message: 'Application sent. The employer will contact you soon.',
    data: { application: mapApplication(row) },
  });
});

/** Worker's own applications, optionally filtered by status. */
const listMyApplications = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 20, maxLimit: 50 });
  const allowed = ['pending', 'accepted', 'rejected', 'withdrawn'];
  const status = allowed.includes(req.query.status) ? req.query.status : null;

  const where = status
    ? 'WHERE a.worker_id = ? AND a.status = ?'
    : 'WHERE a.worker_id = ?';
  const params = status ? [req.user.id, status] : [req.user.id];

  const [rows, totalRow, countRows] = await Promise.all([
    db
      .prepare(`${APPLICATION_SELECT} ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pagination.limit, pagination.offset),
    db.prepare(`SELECT COUNT(*) AS total FROM applications a ${where}`).get(...params),
    db
      .prepare(`SELECT status, COUNT(*) AS total FROM applications WHERE worker_id = ? GROUP BY status`)
      .all(req.user.id),
  ]);

  const counts = countRows.reduce(
    (accumulator, row) => ({ ...accumulator, [row.status]: Number(row.total) }),
    {}
  );

  res.json({
    success: true,
    data: {
      applications: rows.map(mapApplication),
      counts: {
        pending: counts.pending || 0,
        accepted: counts.accepted || 0,
        rejected: counts.rejected || 0,
        withdrawn: counts.withdrawn || 0,
        total: Object.values(counts).reduce((sum, value) => sum + value, 0),
      },
      pagination: buildMeta(pagination, totalRow.total),
    },
  });
});

/** Single application visible to the worker or the job's employer. */
const getApplication = asyncHandler(async (req, res) => {
  const row = await db.prepare(`${APPLICATION_SELECT} WHERE a.id = ?`).get(Number(req.params.id));
  if (!row) throw ApiError.notFound('Application not found');

  if (row.worker_id !== req.user.id && row.job_employer_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You do not have access to this application');
  }

  const application = mapApplication(row);
  application.worker.skills = await getWorkerSkills(row.worker_id);

  res.json({ success: true, data: { application } });
});

/** Worker withdraws a pending application. */
const withdrawApplication = asyncHandler(async (req, res) => {
  const row = await db.prepare('SELECT * FROM applications WHERE id = ?').get(Number(req.params.id));
  if (!row) throw ApiError.notFound('Application not found');
  if (row.worker_id !== req.user.id) throw ApiError.forbidden('This is not your application');
  if (row.status !== 'pending') {
    throw ApiError.badRequest('Only pending applications can be withdrawn');
  }

  await db.prepare("UPDATE applications SET status = 'withdrawn', updated_at = ? WHERE id = ?").run(
    nowIso(),
    row.id
  );

  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(row.job_id);
  if (job) {
    await createNotification(job.employer_id, {
      type: 'application_withdrawn',
      title: 'Application withdrawn',
      body: `${req.user.fullName} withdrew their application for ${job.title}`,
      link: `/employer/jobs/${job.id}/applicants`,
    });
  }

  await logActivity({
    userId: req.user.id,
    action: 'application.withdrawn',
    description: `${req.user.fullName} withdrew an application`,
    entityType: 'application',
    entityId: row.id,
  });

  res.json({ success: true, message: 'Application withdrawn' });
});

/** Employer accepts or rejects a pending application. */
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.validated;
  const row = await db
    .prepare(
      `SELECT a.*, j.title AS job_title, j.employer_id, j.workers_required
       FROM applications a JOIN jobs j ON j.id = a.job_id
       WHERE a.id = ?`
    )
    .get(Number(req.params.id));

  if (!row) throw ApiError.notFound('Application not found');
  if (row.employer_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('Only the employer who posted this job can update applications');
  }
  if (row.status !== 'pending') {
    throw ApiError.badRequest('This application has already been processed');
  }

  await db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(
    status,
    nowIso(),
    row.id
  );

  await createNotification(row.worker_id, {
    type: status === 'accepted' ? 'application_accepted' : 'application_rejected',
    title: status === 'accepted' ? 'Application accepted' : 'Application not selected',
    body:
      status === 'accepted'
        ? `Good news! You were selected for ${row.job_title}. Contact the employer to start work.`
        : `Your application for ${row.job_title} was not selected this time.`,
    link: '/worker/applications',
  });

  await logActivity({
    userId: req.user.id,
    action: 'application.status_changed',
    description: `${req.user.fullName} marked an application as ${status}`,
    entityType: 'application',
    entityId: row.id,
  });

  res.json({
    success: true,
    message: status === 'accepted' ? 'Worker accepted' : 'Application rejected',
  });
});

module.exports = {
  applyToJob,
  listMyApplications,
  getApplication,
  withdrawApplication,
  updateApplicationStatus,
  APPLICATION_SELECT,
};
