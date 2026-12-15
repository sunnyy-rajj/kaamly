/**
 * Rule-based job matching.
 *
 * Every open job gets a 0-100 score built from five explainable parts so the
 * worker can see *why* a job was recommended. No external AI service is used.
 */
const { db } = require('../database');
const { mapJob } = require('../utils/mappers');
const { attachSkills, getWorkerSkillContext } = require('./skillService');
const { JOB_SELECT } = require('./jobService');

const WEIGHTS = {
  skills: 40,
  location: 25,
  category: 15,
  salary: 10,
  experience: 10,
};

const normalise = (value) => String(value || '').trim().toLowerCase();

/** Converts any salary period to an approximate daily figure for comparison. */
function salaryToDaily(amount, period) {
  const value = Number(amount) || 0;
  switch (period) {
    case 'weekly':
      return value / 6;
    case 'monthly':
      return value / 26;
    case 'fixed':
      return value / 30;
    case 'daily':
    default:
      return value;
  }
}

function scoreSkills(context, job) {
  const required = (job.skills || []).map((skill) => skill.id);
  const workerSkills = context.skillIds || [];

  if (required.length === 0) {
    // No specific skill asked for: give partial credit when the worker has skills.
    return workerSkills.length > 0 ? WEIGHTS.skills * 0.5 : 0;
  }

  const matched = required.filter((id) => workerSkills.includes(id)).length;
  return (matched / required.length) * WEIGHTS.skills;
}

function scoreLocation(context, job) {
  const profile = context.profile || {};
  const jobPin = normalise(job.pincode);
  const jobArea = normalise(job.location_area);
  const jobCity = normalise(job.location_city);

  const workerPin = normalise(profile.pincode);
  const workerArea = normalise(profile.area);
  const preferredArea = normalise(profile.preferredArea);
  const workerCity = normalise(profile.city);

  if (jobPin && workerPin && jobPin === workerPin) return WEIGHTS.location;
  if (jobArea && workerArea && jobArea === workerArea) return WEIGHTS.location;
  if (jobArea && preferredArea && jobArea === preferredArea) return WEIGHTS.location * 0.9;
  if (jobCity && workerCity && jobCity === workerCity) return WEIGHTS.location * 0.6;
  return 0;
}

function scoreCategory(context, job) {
  return (context.categories || []).includes(job.category) ? WEIGHTS.category : 0;
}

function scoreSalary(context, job) {
  const expected = Number(context.profile?.expectedSalary) || 0;
  if (!expected) return WEIGHTS.salary * 0.6; // unknown expectation: neutral score

  const expectedDaily = salaryToDaily(expected, context.profile?.salaryPeriod || 'daily');
  const jobDaily = salaryToDaily(job.salary_amount, job.salary_period);
  if (!expectedDaily || !jobDaily) return 0;

  const ratio = jobDaily / expectedDaily;
  if (ratio >= 1) return WEIGHTS.salary;
  if (ratio >= 0.85) return WEIGHTS.salary * 0.8;
  if (ratio >= 0.7) return WEIGHTS.salary * 0.6;
  if (ratio >= 0.5) return WEIGHTS.salary * 0.35;
  return WEIGHTS.salary * 0.15;
}

function scoreExperience(context, job) {
  const years = Number(context.profile?.experienceYears) || 0;

  // Extra weight when the worker has hands-on experience in the asked skills.
  const required = (job.skills || []).map((skill) => skill.id);
  const relevant = (context.skills || []).filter((skill) => required.includes(skill.id));
  const skillYears = relevant.reduce((max, skill) => Math.max(max, skill.experience_years || 0), 0);

  const effective = Math.max(years, skillYears);
  if (effective >= 5) return WEIGHTS.experience;
  if (effective >= 3) return WEIGHTS.experience * 0.85;
  if (effective >= 1) return WEIGHTS.experience * 0.65;
  return WEIGHTS.experience * 0.3;
}

/** Returns { score, breakdown } for one job. */
function scoreJob(context, job) {
  const breakdown = {
    skills: Math.round(scoreSkills(context, job)),
    location: Math.round(scoreLocation(context, job)),
    category: Math.round(scoreCategory(context, job)),
    salary: Math.round(scoreSalary(context, job)),
    experience: Math.round(scoreExperience(context, job)),
  };

  const score = Math.min(100, Object.values(breakdown).reduce((total, part) => total + part, 0));
  return { score, breakdown };
}

/** Adds a `match` object ({ score, breakdown }) to each job row. */
function addMatchScores(context, jobs) {
  if (!context) return jobs.map((job) => ({ ...job, match: null }));
  return jobs.map((job) => ({ ...job, match: scoreJob(context, job) }));
}

/** Recommended open jobs for a worker, highest match first. */
async function getRecommendedJobs(userId, limit = 6) {
  const context = await getWorkerSkillContext(userId);
  if (!context) return [];

  const rows = await db
    .prepare(`${JOB_SELECT} WHERE j.status = 'open' ORDER BY j.created_at DESC LIMIT 120`)
    .all();

  const withSkills = await attachSkills(rows);
  const scored = addMatchScores(context, withSkills)
    .filter((job) => job.match && job.match.score > 0)
    .sort((a, b) => b.match.score - a.match.score || new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit);

  return scored.map((row) =>
    mapJob({ ...row, match_score: row.match.score }, row.skills)
  );
}

module.exports = {
  WEIGHTS,
  salaryToDaily,
  scoreJob,
  addMatchScores,
  getRecommendedJobs,
  getWorkerSkillContext,
};
