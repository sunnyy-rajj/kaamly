const { db } = require('../database');

/** Small helper: returns the first column of the first row as a number. */
function count(sql, params = []) {
  const row = db.prepare(sql).get(...params);
  if (!row) return 0;
  return Number(Object.values(row)[0]) || 0;
}

/** Public, real platform statistics (never fabricated). */
function getPublicStats() {
  return {
    workers: count("SELECT COUNT(*) AS value FROM users WHERE role = 'worker' AND status = 'active'"),
    employers: count("SELECT COUNT(*) AS value FROM users WHERE role = 'employer' AND status = 'active'"),
    jobs: count('SELECT COUNT(*) AS value FROM jobs'),
    openJobs: count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'open'"),
    applications: count('SELECT COUNT(*) AS value FROM applications'),
    placements: count("SELECT COUNT(*) AS value FROM applications WHERE status = 'accepted'"),
    verifiedEmployers: count(
      "SELECT COUNT(*) AS value FROM employer_profiles WHERE verification_status = 'verified'"
    ),
    categories: count("SELECT COUNT(DISTINCT category) AS value FROM jobs"),
  };
}

function getAdminStats() {
  return {
    users: count('SELECT COUNT(*) AS value FROM users'),
    workers: count("SELECT COUNT(*) AS value FROM users WHERE role = 'worker'"),
    employers: count("SELECT COUNT(*) AS value FROM users WHERE role = 'employer'"),
    blockedUsers: count("SELECT COUNT(*) AS value FROM users WHERE status = 'blocked'"),
    jobs: count('SELECT COUNT(*) AS value FROM jobs'),
    activeJobs: count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'open'"),
    closedJobs: count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'closed'"),
    completedJobs: count("SELECT COUNT(*) AS value FROM jobs WHERE status = 'completed'"),
    applications: count('SELECT COUNT(*) AS value FROM applications'),
    pendingApplications: count("SELECT COUNT(*) AS value FROM applications WHERE status = 'pending'"),
    acceptedApplications: count("SELECT COUNT(*) AS value FROM applications WHERE status = 'accepted'"),
    pendingReports: count("SELECT COUNT(*) AS value FROM reports WHERE status = 'pending'"),
    totalReports: count('SELECT COUNT(*) AS value FROM reports'),
    pendingVerifications: count(
      "SELECT COUNT(*) AS value FROM employer_profiles WHERE verification_status = 'pending'"
    ),
    verifiedEmployers: count(
      "SELECT COUNT(*) AS value FROM employer_profiles WHERE verification_status = 'verified'"
    ),
    messages: count('SELECT COUNT(*) AS value FROM messages'),
    reviews: count('SELECT COUNT(*) AS value FROM reviews'),
    unreadContactMessages: count('SELECT COUNT(*) AS value FROM contact_messages WHERE is_read = 0'),
  };
}

module.exports = { getPublicStats, getAdminStats };
