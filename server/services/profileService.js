const { db } = require('../database');
const { mapUser, mapWorkerProfile, mapEmployerProfile } = require('../utils/mappers');
const { getWorkerSkills } = require('./skillService');

/** Rating summary for any user id. */
async function getRatingSummary(userId) {
  const row = await db
    .prepare('SELECT ROUND(AVG(rating), 1) AS average, COUNT(*) AS total FROM reviews WHERE reviewee_id = ?')
    .get(userId);
  return {
    average: row && row.average != null ? Number(row.average) : null,
    total: row ? Number(row.total) : 0,
  };
}

/** Steps used to calculate the worker profile completion percentage. */
function calculateWorkerCompletion(user, profile, skills) {
  const checks = [
    Boolean(user?.fullName),
    Boolean(user?.phone),
    Boolean(user?.avatarUrl),
    Boolean(profile?.city),
    Boolean(profile?.area),
    Boolean(profile?.pincode),
    Boolean(profile?.preferredArea),
    Boolean(profile?.bio),
    Number(profile?.experienceYears) > 0,
    Boolean(profile?.expectedSalary),
    Array.isArray(skills) && skills.length > 0,
  ];

  const completed = checks.filter(Boolean).length;
  return {
    percentage: Math.round((completed / checks.length) * 100),
    completed,
    total: checks.length,
  };
}

/** Full worker bundle: account, profile, skills, rating and completion. */
async function getWorkerBundle(userId) {
  const userRow = await db
    .prepare(
      'SELECT id, email, role, full_name, phone, avatar_url, language, status, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(userId);
  if (!userRow) return null;

  const profileRow = await db.prepare('SELECT * FROM worker_profiles WHERE user_id = ?').get(userId);
  const user = mapUser(userRow);
  const profile = mapWorkerProfile(profileRow);
  const [skills, rating] = await Promise.all([getWorkerSkills(userId), getRatingSummary(userId)]);

  return {
    user,
    profile,
    skills,
    rating,
    completion: calculateWorkerCompletion(user, profile, skills),
  };
}

/** Full employer bundle: account, business profile and rating. */
async function getEmployerBundle(userId) {
  const userRow = await db
    .prepare(
      'SELECT id, email, role, full_name, phone, avatar_url, language, status, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(userId);
  if (!userRow) return null;

  const [profileRow, rating, jobCounts] = await Promise.all([
    db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(userId),
    getRatingSummary(userId),
    db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open,
           SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed
         FROM jobs WHERE employer_id = ?`
      )
      .get(userId),
  ]);

  const user = mapUser(userRow);
  const profile = mapEmployerProfile(profileRow);

  return {
    user,
    profile,
    rating,
    jobCounts: {
      total: Number(jobCounts?.total) || 0,
      open: Number(jobCounts?.open) || 0,
      completed: Number(jobCounts?.completed) || 0,
    },
  };
}

/** Job posting completion percentage for the employer dashboard. */
function calculateEmployerCompletion(user, profile) {
  const checks = [
    Boolean(user?.fullName),
    Boolean(user?.phone),
    Boolean(profile?.businessName),
    Boolean(profile?.contactNumber),
    Boolean(profile?.address),
    Boolean(profile?.city),
    Boolean(profile?.area),
    Boolean(profile?.pincode),
    Boolean(profile?.description),
    Boolean(profile?.logoUrl),
  ];
  const completed = checks.filter(Boolean).length;
  return { percentage: Math.round((completed / checks.length) * 100), completed, total: checks.length };
}

module.exports = {
  getRatingSummary,
  calculateWorkerCompletion,
  calculateEmployerCompletion,
  getWorkerBundle,
  getEmployerBundle,
};
