const { db, nowIso } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { mapNotification } = require('../utils/mappers');

const listNotifications = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query, { defaultLimit: 20, maxLimit: 50 });

  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
    .all(req.user.id, pagination.limit, pagination.offset);

  const total = db
    .prepare('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?')
    .get(req.user.id).total;

  const unread = db
    .prepare('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(req.user.id).total;

  res.json({
    success: true,
    data: {
      notifications: rows.map(mapNotification),
      unreadCount: Number(unread),
      pagination: buildMeta(pagination, total),
    },
  });
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const unread = db
    .prepare('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(req.user.id).total;

  res.json({ success: true, data: { unreadCount: Number(unread) } });
});

const markRead = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const notification = db
    .prepare('SELECT id FROM notifications WHERE id = ? AND user_id = ?')
    .get(id, req.user.id);

  if (!notification) throw ApiError.notFound('Notification not found');

  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
  res.json({ success: true, message: 'Marked as read' });
});

const markAllRead = asyncHandler(async (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  res.json({ success: true, message: 'All notifications marked as read' });
});

const clearRead = asyncHandler(async (req, res) => {
  db.prepare('DELETE FROM notifications WHERE user_id = ? AND is_read = 1').run(req.user.id);
  res.json({ success: true, message: 'Read notifications cleared' });
});

module.exports = { listNotifications, getUnreadCount, markRead, markAllRead, clearRead };
