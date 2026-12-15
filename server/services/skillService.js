const { db } = require('../database');
const { mapWorkerProfile } = require('../utils/mappers');

/** Attaches a `skills` array to each job row. */
async function attachSkills(jobs) {
  if (!jobs || jobs.length === 0) return [];

  const ids = jobs.map((job) => job.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = await db
    .prepare(
      `SELECT js.job_id, s.id, s.name, s.category
       FROM job_skills js
       JOIN skills s ON s.id = js.skill_id
       WHERE js.job_id IN (${placeholders})
       ORDER BY s.name`
    )
    .all(...ids);

  const byJob = new Map();
  for (const row of rows) {
    if (!byJob.has(row.job_id)) byJob.set(row.job_id, []);
    byJob.get(row.job_id).push({ id: row.id, name: row.name, category: row.category });
  }

  return jobs.map((job) => ({ ...job, skills: byJob.get(job.id) || [] }));
}

/** Loads a worker profile, skills and skill categories for matching. */
async function getWorkerSkillContext(userId) {
  const profileRow = await db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(userId);
  if (!profileRow) return null;

  const skills = await db
    .prepare(
      `SELECT s.id, s.name, s.category, ws.experience_years
       FROM worker_skills ws
       JOIN skills s ON s.id = ws.skill_id
       WHERE ws.worker_id = ?`
    )
    .all(profileRow.id);

  return {
    profile: mapWorkerProfile(profileRow),
    skills,
    skillIds: skills.map((skill) => skill.id),
    categories: [...new Set(skills.map((skill) => skill.category))],
  };
}

/** Loads the skill list attached to one worker, using the user id. */
async function getWorkerSkills(userId) {
  const profileRow = await db.prepare('SELECT id FROM worker_profiles WHERE user_id = ?').get(userId);
  if (!profileRow) return [];

  return db
    .prepare(
      `SELECT s.id, s.name, s.category, ws.experience_years as "experienceYears"
       FROM worker_skills ws
       JOIN skills s ON s.id = ws.skill_id
       WHERE ws.worker_id = ?
       ORDER BY s.name`
    )
    .all(profileRow.id);
}

module.exports = { attachSkills, getWorkerSkillContext, getWorkerSkills };
