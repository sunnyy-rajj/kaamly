const { db } = require('../database');

/** Small helper: returns the first column of the first row as a number. */
async function count(sql, params = []) {
  const row = await db.prepare(sql).get(...params);
  if (!row) return 0;
  return Number(Object.values(row)[0]) || 0;
}

/** Public, real platform statistics (never fabricated). */
async function getPublicStats() {
  const [
    workers,
    employers,
    jobs,
    openJobs,
    applications,
    placements,
    verifiedEmployers,
    categories,
  ] = await Promise.all([
    count("SELECT COUNT(*) AS value FROM users WHERE role = 'worker' AND status = 'active'"),
    count("SELECT COUNT(*) AS value FROM users WHERE role = 'employer' AND status = 'active'"),
    count('SELECT COUNT(*) AS value FROM jobs'),
    count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'open'"),
    count('SELECT COUNT(*) AS value FROM applications'),
    count("SELECT COUNT(*) AS value FROM applications WHERE status = 'accepted'"),
    count("SELECT COUNT(*) AS value FROM employer_profiles WHERE verification_status = 'verified'"),
    count('SELECT COUNT(DISTINCT category) AS value FROM jobs'),
  ]);

  return {
    workers,
    employers,
    jobs,
    openJobs,
    applications,
    placements,
    verifiedEmployers,
    categories,
  };
}

async function getAdminStats() {
  const [
    users,
    workers,
    employers,
    blockedUsers,
    jobs,
    activeJobs,
    closedJobs,
    completedJobs,
    applications,
    pendingApplications,
    acceptedApplications,
    pendingReports,
    totalReports,
    pendingVerifications,
    verifiedEmployers,
    messages,
    reviews,
    unreadContactMessages,
  ] = await Promise.all([
    count('SELECT COUNT(*) AS value FROM users'),
    count("SELECT COUNT(*) AS value FROM users WHERE role = 'worker'"),
    count("SELECT COUNT(*) AS value FROM users WHERE role = 'employer'"),
    count("SELECT COUNT(*) AS value FROM users WHERE status = 'blocked'"),
    count('SELECT COUNT(*) AS value FROM jobs'),
    count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'open'"),
    count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'closed'"),
    count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'completed'"),
    count('SELECT COUNT(*) AS value FROM applications'),
    count("SELECT COUNT(*) AS value FROM applications WHERE status = 'pending'"),
    count("SELECT COUNT(*) AS value FROM applications WHERE status = 'accepted'"),
    count("SELECT COUNT(*) AS value FROM reports WHERE status = 'pending'"),
    count('SELECT COUNT(*) AS value FROM reports'),
    count("SELECT COUNT(*) AS value FROM employer_profiles WHERE verification_status = 'pending'"),
    count("SELECT COUNT(*) AS value FROM employer_profiles WHERE verification_status = 'verified'"),
    count('SELECT COUNT(*) AS value FROM messages'),
    count('SELECT COUNT(*) AS value FROM reviews'),
    count('SELECT COUNT(*) AS value FROM contact_messages WHERE is_read = 0'),
  ]);

  return {
    users,
    workers,
    employers,
    blockedUsers,
    jobs,
    activeJobs,
    closedJobs,
    completedJobs,
    applications,
    pendingApplications,
    acceptedApplications,
    pendingReports,
    totalReports,
    pendingVerifications,
    verifiedEmployers,
    messages,
    reviews,
    unreadContactMessages,
  };
}

module.exports = { getPublicStats, getAdminStats };
