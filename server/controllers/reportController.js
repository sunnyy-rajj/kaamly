const { db } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { mapReport } = require('../utils/mappers');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

const REPORT_SELECT = `SELECT r.*, rep.full_name AS reporter_name, rep.role AS reporter_role,
    j.title AS target_job_title, tu.full_name AS target_user_name
  FROM reports r
  JOIN users rep ON rep.id = r.reporter_id
  LEFT JOIN jobs j ON j.id = r.target_job_id
  LEFT JOIN users tu ON tu.id = r.target_user_id`;

/** A worker or employer reports a fake job, fraudulent employer or bad account. */
const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = req.validated;

  let targetJobId = null;
  let targetUserId = null;

  if (targetType === 'job') {
    const job = await db.prepare('SELECT id, title, employer_id FROM jobs WHERE id = ?').get(targetId);
    if (!job) throw ApiError.notFound('This job could not be found');
    if (job.employer_id === req.user.id) throw ApiError.badRequest('You cannot report your own job');
    targetJobId = job.id;
    targetUserId = job.employer_id;
  } else {
    const user = await db.prepare('SELECT id, full_name FROM users WHERE id = ?').get(targetId);
    if (!user) throw ApiError.notFound('This account could not be found');
    if (user.id === req.user.id) throw ApiError.badRequest('You cannot report your own account');
    targetUserId = user.id;
  }

  const duplicate = targetJobId
    ? await db
        .prepare(
          "SELECT id FROM reports WHERE reporter_id = ? AND target_type = 'job' AND target_job_id = ? AND status = 'pending'"
        )
        .get(req.user.id, targetJobId)
    : await db
        .prepare(
          "SELECT id FROM reports WHERE reporter_id = ? AND target_type = 'user' AND target_user_id = ? AND status = 'pending'"
        )
        .get(req.user.id, targetUserId);

  if (duplicate) throw ApiError.conflict('You have already reported this. Our team is reviewing it.');

  const result = await db
    .prepare(
      `INSERT INTO reports (reporter_id, target_type, target_job_id, target_user_id, reason, details)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(req.user.id, targetType, targetJobId, targetUserId, reason, details || null);

  const admins = await db.prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'").all();
  for (const admin of admins) {
    await createNotification(admin.id, {
      type: 'report_created',
      title: 'New report submitted',
      body: `${req.user.fullName} reported a ${targetType}`,
      link: '/admin/reports',
    });
  }

  await logActivity({
    userId: req.user.id,
    action: 'report.created',
    description: `${req.user.fullName} reported a ${targetType}`,
    entityType: 'report',
    entityId: Number(result.lastInsertRowid),
  });

  res.status(201).json({
    success: true,
    message: 'Report submitted. Our team will review it shortly.',
    data: { id: Number(result.lastInsertRowid) },
  });
});

const listMyReports = asyncHandler(async (req, res) => {
  const rows = await db
    .prepare(`${REPORT_SELECT} WHERE r.reporter_id = ? ORDER BY r.created_at DESC`)
    .all(req.user.id);

  res.json({ success: true, data: { reports: rows.map(mapReport) } });
});

module.exports = { createReport, listMyReports, REPORT_SELECT };
