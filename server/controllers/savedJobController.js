const { db } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { mapJob } = require('../utils/mappers');
const { attachSkills } = require('../services/skillService');
const { JOB_COLUMNS } = require('../services/jobService');

const listSavedJobs = asyncHandler(async (req, res) => {
  const rows = await db
    .prepare(
      `SELECT ${JOB_COLUMNS}
       FROM saved_jobs sj
       JOIN jobs j ON j.id = sj.job_id
       JOIN users u ON u.id = j.employer_id
       LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id
       WHERE sj.worker_id = ?
       ORDER BY sj.created_at DESC`
    )
    .all(req.user.id);

  const jobs = (await attachSkills(rows)).map((row) => mapJob(row, row.skills));
  res.json({ success: true, data: { jobs } });
});

const saveJob = asyncHandler(async (req, res) => {
  const jobId = req.validated.jobId;
  const job = await db.prepare('SELECT id, title FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('This job could not be found');

  const existing = await db
    .prepare('SELECT id FROM saved_jobs WHERE worker_id = ? AND job_id = ?')
    .get(req.user.id, jobId);

  if (!existing) {
    await db.prepare('INSERT INTO saved_jobs (worker_id, job_id) VALUES (?, ?)').run(req.user.id, jobId);
  }

  res.status(201).json({ success: true, message: 'Job saved', data: { saved: true } });
});

const removeSavedJob = asyncHandler(async (req, res) => {
  const jobId = Number(req.params.jobId);
  const result = await db
    .prepare('DELETE FROM saved_jobs WHERE worker_id = ? AND job_id = ?')
    .run(req.user.id, jobId);

  if (!result.changes) throw ApiError.notFound('This job is not in your saved list');

  res.json({ success: true, message: 'Removed from saved jobs', data: { saved: false } });
});

module.exports = { listSavedJobs, saveJob, removeSavedJob };
