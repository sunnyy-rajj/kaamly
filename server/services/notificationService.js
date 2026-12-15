const { db } = require('../database');

/**
 * Creates an in-app notification.
 * Never throws: a failed notification should not fail the main action.
 */
async function createNotification(userId, { type, title, body = null, link = null }) {
  try {
    const result = await db
      .prepare(
        `INSERT INTO notifications (user_id, type, title, body, link)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(userId, type, title, body, link);
    return Number(result.lastInsertRowid);
  } catch (error) {
    console.warn('[notifications] could not create notification:', error.message);
    return null;
  }
}

/**
 * Notifies active workers who are a plausible match for a newly posted job:
 * same city, or at least one overlapping skill. Capped so a single job post
 * cannot flood the notification table.
 */
async function notifyMatchingWorkers(job, limit = 25) {
  const workers = await db
    .prepare(
      `SELECT DISTINCT u.id
       FROM users u
       JOIN worker_profiles wp ON wp.user_id = u.id
       WHERE u.role = 'worker'
         AND u.status = 'active'
         AND (
           LOWER(COALESCE(wp.city, '')) = LOWER(?)
           OR EXISTS (
             SELECT 1
             FROM worker_skills ws
             JOIN job_skills js ON js.skill_id = ws.skill_id
             WHERE ws.worker_id = wp.id AND js.job_id = ?
           )
         )
       LIMIT ?`
    )
    .all(job.location_city || '', job.id, limit);

  for (const worker of workers) {
    await createNotification(worker.id, {
      type: 'job_match',
      title: 'New job near you',
      body: `${job.title} in ${job.location_area || job.location_city}`,
      link: `/jobs/${job.id}`,
    });
  }

  return workers.length;
}

module.exports = { createNotification, notifyMatchingWorkers };
