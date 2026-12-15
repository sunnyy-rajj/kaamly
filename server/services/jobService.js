const { db } = require('../database');
const { mapJob } = require('../utils/mappers');
const { attachSkills } = require('./skillService');

/** Columns joined onto every job query so the client gets employer info in one call. */
const JOB_COLUMNS = `j.*,
    u.full_name AS employer_name,
    u.phone AS employer_phone,
    ep.business_name,
    ep.city AS employer_city,
    ep.area AS employer_area,
    ep.logo_url,
    ep.verification_status,
    (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status != 'withdrawn') AS applicant_count,
    (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'accepted') AS accepted_count,
    (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.reviewee_id = j.employer_id) AS employer_rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.reviewee_id = j.employer_id) AS employer_review_count`;

const JOB_FROM = `FROM jobs j
  JOIN users u ON u.id = j.employer_id
  LEFT JOIN employer_profiles ep ON ep.user_id = j.employer_id`;

const JOB_SELECT = `SELECT ${JOB_COLUMNS} ${JOB_FROM}`;

/** SQL expression for comparing salaries across daily/weekly/monthly/fixed. */
const DAILY_SALARY_SQL = `(CASE j.salary_period
    WHEN 'daily' THEN j.salary_amount
    WHEN 'weekly' THEN j.salary_amount / 6.0
    WHEN 'monthly' THEN j.salary_amount / 26.0
    ELSE j.salary_amount / 30.0
  END)`;

const SORTS = {
  newest: 'j.created_at DESC',
  oldest: 'j.created_at ASC',
  salary: `${DAILY_SALARY_SQL} DESC`,
};

/** Builds the shared WHERE clause for job search. */
function buildFilters(filters = {}) {
  const clauses = [];
  const params = [];

  clauses.push('j.status = ?');
  params.push(filters.status || 'open');

  if (filters.employerId) {
    clauses.push('j.employer_id = ?');
    params.push(filters.employerId);
  }

  if (filters.q) {
    const like = `%${filters.q}%`;
    clauses.push(
      `(j.title LIKE ? OR j.description LIKE ? OR j.category LIKE ? OR EXISTS (
         SELECT 1 FROM job_skills js2
         JOIN skills s2 ON s2.id = js2.skill_id
         WHERE js2.job_id = j.id AND s2.name LIKE ?
       ))`
    );
    params.push(like, like, like, like);
  }

  if (filters.city) {
    clauses.push('LOWER(j.location_city) LIKE ?');
    params.push(`%${filters.city.toLowerCase()}%`);
  }

  if (filters.area) {
    clauses.push('LOWER(COALESCE(j.location_area, \'\')) LIKE ?');
    params.push(`%${filters.area.toLowerCase()}%`);
  }

  if (filters.pincode) {
    clauses.push('j.pincode = ?');
    params.push(filters.pincode);
  }

  if (filters.category) {
    clauses.push('j.category = ?');
    params.push(filters.category);
  }

  if (Array.isArray(filters.skillIds) && filters.skillIds.length > 0) {
    const placeholders = filters.skillIds.map(() => '?').join(',');
    clauses.push(
      `EXISTS (SELECT 1 FROM job_skills js3 WHERE js3.job_id = j.id AND js3.skill_id IN (${placeholders}))`
    );
    params.push(...filters.skillIds);
  }

  if (filters.minSalary) {
    clauses.push(`${DAILY_SALARY_SQL} >= ?`);
    params.push(Number(filters.minSalary));
  }

  if (filters.maxSalary) {
    clauses.push(`${DAILY_SALARY_SQL} <= ?`);
    params.push(Number(filters.maxSalary));
  }

  return { where: `WHERE ${clauses.join(' AND ')}`, params };
}

/** Paginated job search returning mapped jobs plus total count. */
async function listJobs(filters = {}, pagination = { limit: 12, offset: 0 }) {
  const { where, params } = buildFilters(filters);
  const orderBy = SORTS[filters.sort] || SORTS.newest;

  const [rows, countRow] = await Promise.all([
    db
      .prepare(`${JOB_SELECT} ${where} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
      .all(...params, pagination.limit, pagination.offset),
    db.prepare(`SELECT COUNT(*) AS total FROM jobs j ${where}`).get(...params),
  ]);

  const total = Number(countRow?.total) || 0;
  const withSkills = await attachSkills(rows);
  return { items: withSkills.map((row) => mapJob(row, row.skills)), total };
}

/** One job (any status) with employer details and skills. */
async function getJobRow(id) {
  return db.prepare(`${JOB_SELECT} WHERE j.id = ?`).get(id);
}

async function getJob(id) {
  const row = await getJobRow(id);
  if (!row) return null;
  const [withSkills] = await attachSkills([row]);
  return mapJob(withSkills, withSkills.skills);
}

/** Application + saved state for a worker looking at a job. */
async function getWorkerJobState(jobId, workerId) {
  if (!workerId) return { hasApplied: false, applicationStatus: null, applicationId: null, isSaved: false };

  const [application, saved] = await Promise.all([
    db
      .prepare('SELECT id, status FROM applications WHERE job_id = ? AND worker_id = ?')
      .get(jobId, workerId),
    db
      .prepare('SELECT id FROM saved_jobs WHERE job_id = ? AND worker_id = ?')
      .get(jobId, workerId),
  ]);

  return {
    hasApplied: Boolean(application && application.status !== 'withdrawn'),
    applicationStatus: application ? application.status : null,
    applicationId: application ? application.id : null,
    isSaved: Boolean(saved),
  };
}

module.exports = {
  JOB_COLUMNS,
  JOB_FROM,
  JOB_SELECT,
  DAILY_SALARY_SQL,
  listJobs,
  getJob,
  getJobRow,
  getWorkerJobState,
  buildFilters,
};
