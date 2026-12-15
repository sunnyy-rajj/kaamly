const { db, nowIso, transaction } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { mapJob, mapApplication, mapEmployerProfile } = require('../utils/mappers');
const { isCategory } = require('../config/constants');
const { JOB_SELECT, listJobs, getJobRow, getWorkerJobState } = require('../services/jobService');
const { attachSkills } = require('../services/skillService');
const { addMatchScores, getWorkerSkillContext } = require('../services/matchingService');
const { notifyMatchingWorkers, createNotification } = require('../services/notificationService');
const { getRatingSummary } = require('../services/profileService');
const { logActivity } = require('../services/activityService');
const { getWorkerSkills } = require('../services/skillService');

const SORT_VALUES = ['newest', 'oldest', 'salary'];

function parseSkillIds(raw) {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(',');
  return list
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
}

/** Public job search. Adds match scores when a worker is signed in. */
const searchJobs = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 9, maxLimit: 30 });
  const filters = {
    q: req.query.q?.trim() || undefined,
    city: req.query.city?.trim() || undefined,
    area: req.query.area?.trim() || undefined,
    pincode: req.query.pincode?.trim() || undefined,
    category: req.query.category?.trim() || undefined,
    status: req.query.status && ['open', 'closed', 'completed'].includes(req.query.status)
      ? req.query.status
      : 'open',
    sort: SORT_VALUES.includes(req.query.sort) ? req.query.sort : 'newest',
    skillIds: parseSkillIds(req.query.skills),
    minSalary: req.query.minSalary ? Number(req.query.minSalary) : undefined,
    maxSalary: req.query.maxSalary ? Number(req.query.maxSalary) : undefined,
  };

  const { items, total } = await listJobs(filters, pagination);

  let jobs = items;
  let context = null;
  if (req.user && req.user.role === 'worker') {
    context = await getWorkerSkillContext(req.user.id);
  }

  if (context) {
    jobs = addMatchScores(context, items).map((job) => ({
      ...job,
      matchScore: job.match.score,
      matchBreakdown: job.match.breakdown,
    }));
    if (filters.sort === 'match') {
      jobs.sort((a, b) => b.matchScore - a.matchScore);
    }
    jobs = jobs.map((job) => ({ ...job, match: undefined, matchBreakdown: undefined }));
  }

  res.json({
    success: true,
    data: {
      jobs,
      pagination: buildMeta(pagination, total),
      filters: { ...filters, skills: filters.skillIds },
    },
  });
});

/** Single job with employer info, skills, worker state and similar jobs. */
const getJob = asyncHandler(async (req, res) => {
  const row = await getJobRow(Number(req.params.id));
  if (!row) throw ApiError.notFound('This job could not be found');

  const [withSkills] = await attachSkills([row]);
  const job = mapJob(withSkills, withSkills.skills);

  const [employerProfile, employerJobCounts, workerState, similarRows, employerRating] = await Promise.all([
    db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(job.employerId),
    db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed
         FROM jobs WHERE employer_id = ?`
      )
      .get(job.employerId),
    req.user && req.user.role === 'worker'
      ? getWorkerJobState(job.id, req.user.id)
      : Promise.resolve({ hasApplied: false, applicationStatus: null, applicationId: null, isSaved: false }),
    db
      .prepare(
        `${JOB_SELECT} WHERE j.status = 'open' AND j.id != ? AND j.category = ? ORDER BY j.created_at DESC LIMIT 3`
      )
      .all(job.id, job.category),
    getRatingSummary(job.employerId),
  ]);

  const similar = (await attachSkills(similarRows)).map((similarRow) => mapJob(similarRow, similarRow.skills));

  res.json({
    success: true,
    data: {
      job,
      employer: {
        ...job.employer,
        profile: mapEmployerProfile(employerProfile),
        rating: employerRating,
        jobCounts: {
          total: Number(employerJobCounts?.total) || 0,
          open: Number(employerJobCounts?.open) || 0,
          completed: Number(employerJobCounts?.completed) || 0,
        },
      },
      workerState,
      similarJobs: similar,
      isOwner: req.user ? req.user.id === job.employerId : false,
    },
  });
});

const replaceJobSkills = async (jobId, skillIds) => {
  await db.prepare('DELETE FROM job_skills WHERE job_id = ?').run(jobId);
  const insert = db.prepare('INSERT INTO job_skills (job_id, skill_id) VALUES (?, ?)');
  for (const skillId of skillIds) await insert.run(jobId, skillId);
};

const createJob = asyncHandler(async (req, res) => {
  const values = req.validated;

  if (values.category && !isCategory(values.category)) {
    throw ApiError.badRequest('Please choose a valid job category');
  }

  const skillIds = values.skillIds || [];
  if (skillIds.length > 0) {
    const placeholders = skillIds.map(() => '?').join(',');
    const found = await db.prepare(`SELECT id FROM skills WHERE id IN (${placeholders})`).all(...skillIds);
    if (found.length !== skillIds.length) throw ApiError.badRequest('Some selected skills are invalid');
  }

  const result = await db
    .prepare(
      `INSERT INTO jobs (employer_id, title, description, category, salary_amount, salary_period,
                         location_city, location_area, pincode, workers_required, duration, joining_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      values.title,
      values.description,
      values.category,
      values.salaryAmount,
      values.salaryPeriod,
      values.city,
      values.area || null,
      values.pincode || null,
      values.workersRequired || 1,
      values.duration || null,
      values.joiningDate || null
    );

  const jobId = Number(result.lastInsertRowid);
  await replaceJobSkills(jobId, skillIds);

  // Tell nearby workers with matching skills about the new job.
  await notifyMatchingWorkers({ id: jobId, title: values.title, location_city: values.city, location_area: values.area });

  await logActivity({
    userId: req.user.id,
    action: 'job.created',
    description: `${req.user.fullName} posted a job: ${values.title}`,
    entityType: 'job',
    entityId: jobId,
  });

  const row = await getJobRow(jobId);
  const [withSkills] = await attachSkills([row]);

  res.status(201).json({
    success: true,
    message: 'Job posted successfully',
    data: { job: mapJob(withSkills, withSkills.skills) },
  });
});

const updateJob = asyncHandler(async (req, res) => {
  const jobId = Number(req.params.id);
  const existing = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!existing) throw ApiError.notFound('This job could not be found');

  if (existing.employer_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only edit jobs you posted');
  }

  const values = req.validated;
  if (values.category && !isCategory(values.category)) {
    throw ApiError.badRequest('Please choose a valid job category');
  }

  const columnMap = {
    title: 'title',
    description: 'description',
    category: 'category',
    salaryAmount: 'salary_amount',
    salaryPeriod: 'salary_period',
    city: 'location_city',
    area: 'location_area',
    pincode: 'pincode',
    workersRequired: 'workers_required',
    duration: 'duration',
    joiningDate: 'joining_date',
  };

  const updates = [];
  const params = [];
  for (const [field, column] of Object.entries(columnMap)) {
    if (values[field] !== undefined) {
      updates.push(`${column} = ?`);
      params.push(values[field]);
    }
  }

  if (values.skillIds !== undefined) {
    const skillIds = values.skillIds;
    if (skillIds.length > 0) {
      const placeholders = skillIds.map(() => '?').join(',');
      const found = await db.prepare(`SELECT id FROM skills WHERE id IN (${placeholders})`).all(...skillIds);
      if (found.length !== skillIds.length) throw ApiError.badRequest('Some selected skills are invalid');
    }
  }

  if (updates.length > 0) {
    updates.push('updated_at = ?');
    params.push(nowIso(), jobId);
    await db.prepare(`UPDATE jobs SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  }

  if (values.skillIds !== undefined) await replaceJobSkills(jobId, values.skillIds);

  const row = await getJobRow(jobId);
  const [withSkills] = await attachSkills([row]);

  await logActivity({
    userId: req.user.id,
    action: 'job.updated',
    description: `${req.user.fullName} updated the job: ${row.title}`,
    entityType: 'job',
    entityId: jobId,
  });

  res.json({
    success: true,
    message: 'Job updated',
    data: { job: mapJob(withSkills, withSkills.skills) },
  });
});

const deleteJob = asyncHandler(async (req, res) => {
  const jobId = Number(req.params.id);
  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('This job could not be found');

  if (job.employer_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only delete jobs you posted');
  }

  await db.prepare('DELETE FROM jobs WHERE id = ?').run(jobId);

  await logActivity({
    userId: req.user.id,
    action: 'job.deleted',
    description: `${req.user.fullName} deleted the job: ${job.title}`,
    entityType: 'job',
    entityId: jobId,
  });

  res.json({ success: true, message: 'Job deleted' });
});

const updateJobStatus = asyncHandler(async (req, res) => {
  const jobId = Number(req.params.id);
  const { status } = req.validated;
  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('This job could not be found');

  if (job.employer_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only update jobs you posted');
  }

  await db.prepare('UPDATE jobs SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso(), jobId);

  if (status === 'completed') {
    const accepted = await db
      .prepare("SELECT worker_id FROM applications WHERE job_id = ? AND status = 'accepted'")
      .all(jobId);

    for (const worker of accepted) {
      await createNotification(worker.worker_id, {
        type: 'job_completed',
        title: 'Work completed — leave a review',
        body: `${job.title} was marked completed. Share your experience with the employer.`,
        link: '/worker/applications',
      });
    }
  }

  await logActivity({
    userId: req.user.id,
    action: 'job.status_changed',
    description: `${req.user.fullName} marked ${job.title} as ${status}`,
    entityType: 'job',
    entityId: jobId,
  });

  res.json({ success: true, message: `Job marked as ${status}` });
});

const listMyJobs = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const status = ['open', 'closed', 'completed'].includes(req.query.status) ? req.query.status : null;

  const where = status ? 'WHERE j.employer_id = ? AND j.status = ?' : 'WHERE j.employer_id = ?';
  const params = status ? [req.user.id, status] : [req.user.id];

  const [rows, totalRow] = await Promise.all([
    db
      .prepare(`${JOB_SELECT} ${where} ORDER BY j.created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pagination.limit, pagination.offset),
    db.prepare(`SELECT COUNT(*) AS total FROM jobs j ${where}`).get(...params),
  ]);

  const jobs = (await attachSkills(rows)).map((row) => mapJob(row, row.skills));

  res.json({ success: true, data: { jobs, pagination: buildMeta(pagination, totalRow.total) } });
});

/** Applicants for one of the employer's jobs, with worker profile details. */
const listApplicants = asyncHandler(async (req, res) => {
  const jobId = Number(req.params.id);
  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('This job could not be found');

  if (job.employer_id !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only view applicants for your own jobs');
  }

  const rows = await db
    .prepare(
      `SELECT a.*, u.full_name AS worker_name, u.email AS worker_email, u.phone AS worker_phone,
              u.avatar_url AS worker_avatar, wp.city AS worker_city, wp.area AS worker_area,
              wp.experience_years AS worker_experience, wp.expected_salary AS worker_expected_salary,
              wp.salary_period AS worker_salary_period, wp.bio AS worker_bio,
              j.title AS job_title, j.status AS job_status, j.employer_id AS job_employer_id
       FROM applications a
       JOIN users u ON u.id = a.worker_id
       LEFT JOIN worker_profiles wp ON wp.user_id = u.id
       JOIN jobs j ON j.id = a.job_id
       WHERE a.job_id = ? AND a.status != 'withdrawn'
       ORDER BY a.created_at DESC`
    )
    .all(jobId);

  const applications = await Promise.all(
    rows.map(async (row) => {
      const application = mapApplication(row);
      application.worker.bio = row.worker_bio;
      const [skills, rating] = await Promise.all([
        getWorkerSkills(row.worker_id),
        getRatingSummary(row.worker_id),
      ]);
      application.worker.skills = skills;
      application.worker.rating = rating;
      return application;
    })
  );

  res.json({
    success: true,
    data: {
      job: {
        id: job.id,
        title: job.title,
        status: job.status,
        workersRequired: job.workers_required,
        city: job.location_city,
        area: job.location_area,
      },
      applications,
      counts: {
        total: applications.length,
        pending: applications.filter((item) => item.status === 'pending').length,
        accepted: applications.filter((item) => item.status === 'accepted').length,
        rejected: applications.filter((item) => item.status === 'rejected').length,
      },
    },
  });
});

/** Categories with live counts, used by the homepage category grid. */
const categorySummary = asyncHandler(async (req, res) => {
  const rows = await db
    .prepare("SELECT category, COUNT(*) AS total FROM jobs WHERE status = 'open' GROUP BY category")
    .all();
  const counts = new Map(rows.map((row) => [row.category, Number(row.total)]));
  res.json({ success: true, data: { counts: Object.fromEntries(counts) } });
});

module.exports = {
  searchJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  updateJobStatus,
  listMyJobs,
  listApplicants,
  categorySummary,
};
