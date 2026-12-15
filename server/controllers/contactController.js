const { db } = require('../database');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

/** Stores a message submitted from the public Contact page. */
const sendContactMessage = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.validated;

  const result = await db
    .prepare(
      'INSERT INTO contact_messages (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)'
    )
    .run(name, email, phone || null, subject, message);

  const admins = await db.prepare("SELECT id FROM users WHERE role = 'admin' AND status = 'active'").all();
  for (const admin of admins) {
    await createNotification(admin.id, {
      type: 'contact_message',
      title: 'New contact message',
      body: `${name}: ${subject}`,
      link: '/admin/reports',
    });
  }

  await logActivity({
    userId: null,
    action: 'contact.message',
    description: `${name} sent a contact message`,
    entityType: 'contact_message',
    entityId: Number(result.lastInsertRowid),
  });

  res.status(201).json({
    success: true,
    message: 'Thank you! Our team will get back to you shortly.',
  });
});

module.exports = { sendContactMessage };
