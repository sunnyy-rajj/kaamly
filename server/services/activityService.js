const { db } = require('../database');

/** Records a platform event shown in the admin activity feed. */
async function logActivity({ userId = null, action, description, entityType = null, entityId = null }) {
  try {
    await db
      .prepare(
        `INSERT INTO activity_logs (user_id, action, description, entity_type, entity_id)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(userId, action, description, entityType, entityId);
  } catch (error) {
    // Activity logging must never break a user action.
    console.warn('[activity] could not record event:', error.message);
  }
}

module.exports = { logActivity };
