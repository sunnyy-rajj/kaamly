const { db, nowIso } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const CONVERSATION_SELECT = `SELECT c.*,
    j.title AS job_title, j.status AS job_status,
    wu.full_name AS worker_name, wu.avatar_url AS worker_avatar,
    eu.full_name AS employer_name, eu.avatar_url AS employer_avatar,
    ep.business_name,
    (SELECT m.body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message,
    (SELECT m.created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message_at,
    (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id AND m.sender_id != ? AND m.read_at IS NULL) AS unread_count
  FROM conversations c
  JOIN jobs j ON j.id = c.job_id
  JOIN users wu ON wu.id = c.worker_id
  JOIN users eu ON eu.id = c.employer_id
  LEFT JOIN employer_profiles ep ON ep.user_id = c.employer_id`;

function shapeConversation(row, viewerId) {
  const isWorker = row.worker_id === viewerId;
  const employerName = row.business_name || row.employer_name;
  return {
    id: row.id,
    jobId: row.job_id,
    jobTitle: row.job_title,
    jobStatus: row.job_status,
    workerId: row.worker_id,
    employerId: row.employer_id,
    otherParty: isWorker
      ? { id: row.employer_id, name: employerName, avatarUrl: row.employer_avatar, role: 'employer' }
      : { id: row.worker_id, name: row.worker_name, avatarUrl: row.worker_avatar, role: 'worker' },
    lastMessage: row.last_message || null,
    lastMessageAt: row.last_message_at || null,
    unreadCount: Number(row.unread_count) || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Loads a conversation the viewer participates in (unread count placeholder comes first). */
async function findConversationForViewer(id, viewerId) {
  return db
    .prepare(`${CONVERSATION_SELECT} WHERE c.id = ? AND (c.worker_id = ? OR c.employer_id = ?)`)
    .get(viewerId, id, viewerId, viewerId);
}

const listConversations = asyncHandler(async (req, res) => {
  const rows = await db
    .prepare(
      `${CONVERSATION_SELECT}
       WHERE c.worker_id = ? OR c.employer_id = ?
       ORDER BY COALESCE((SELECT m.created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1), c.created_at) DESC`
    )
    .all(req.user.id, req.user.id, req.user.id);

  res.json({
    success: true,
    data: { conversations: rows.map((row) => shapeConversation(row, req.user.id)) },
  });
});

/** Opens (or creates) the single conversation between a worker and an employer for a job. */
const openConversation = asyncHandler(async (req, res) => {
  const { jobId, workerId } = req.validated;

  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
  if (!job) throw ApiError.notFound('This job could not be found');

  let resolvedWorkerId = Number(workerId) || null;

  if (req.user.role === 'worker') {
    if (resolvedWorkerId && resolvedWorkerId !== req.user.id) {
      throw ApiError.forbidden('You can only message employers about your own applications');
    }
    resolvedWorkerId = req.user.id;
  } else if (req.user.role === 'employer') {
    if (job.employer_id !== req.user.id) {
      throw ApiError.forbidden('You can only message workers who applied to your jobs');
    }
    if (!resolvedWorkerId) throw ApiError.badRequest('Worker is required');
  } else {
    throw ApiError.forbidden('Messaging is available for workers and employers');
  }

  const application = await db
    .prepare(
      "SELECT id FROM applications WHERE job_id = ? AND worker_id = ? AND status != 'withdrawn'"
    )
    .get(jobId, resolvedWorkerId);

  if (!application) {
    throw ApiError.forbidden('Messaging opens once a worker has applied for this job');
  }

  let conversation = await db
    .prepare('SELECT * FROM conversations WHERE job_id = ? AND worker_id = ?')
    .get(jobId, resolvedWorkerId);

  if (!conversation) {
    const result = await db
      .prepare('INSERT INTO conversations (job_id, worker_id, employer_id) VALUES (?, ?, ?)')
      .run(jobId, resolvedWorkerId, job.employer_id);
    conversation = { id: Number(result.lastInsertRowid) };
  }

  const row = await findConversationForViewer(conversation.id, req.user.id);
  res.json({ success: true, data: { conversation: shapeConversation(row, req.user.id) } });
});

/** Messages in one conversation (participants only). */
const getMessages = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const row = await findConversationForViewer(id, req.user.id);
  if (!row) throw ApiError.notFound('Conversation not found');

  const messages = (
    await db
      .prepare(
        `SELECT m.id, m.conversation_id, m.sender_id, m.body, m.created_at, m.read_at, u.full_name AS sender_name
         FROM messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.conversation_id = ?
         ORDER BY m.created_at ASC, m.id ASC`
      )
      .all(id)
  ).map((message) => ({
    id: message.id,
    conversationId: message.conversation_id,
    senderId: message.sender_id,
    senderName: message.sender_name,
    body: message.body,
    createdAt: message.created_at,
    readAt: message.read_at,
    isMine: message.sender_id === req.user.id,
  }));

  res.json({
    success: true,
    data: { conversation: shapeConversation(row, req.user.id), messages },
  });
});

const sendMessage = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { body } = req.validated;

  const row = await findConversationForViewer(id, req.user.id);
  if (!row) throw ApiError.notFound('Conversation not found');

  const result = await db
    .prepare('INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)')
    .run(id, req.user.id, body);

  await db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(nowIso(), id);

  const recipientId = row.worker_id === req.user.id ? row.employer_id : row.worker_id;
  await createNotification(recipientId, {
    type: 'message',
    title: 'New message',
    body: `${req.user.fullName}: ${body.slice(0, 80)}`,
    link: `/${req.user.role === 'worker' ? 'employer' : 'worker'}/messages`,
  });

  const message = await db
    .prepare(
      `SELECT m.*, u.full_name AS sender_name FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ?`
    )
    .get(Number(result.lastInsertRowid));

  res.status(201).json({
    success: true,
    data: {
      message: {
        id: message.id,
        conversationId: message.conversation_id,
        senderId: message.sender_id,
        senderName: message.sender_name,
        body: message.body,
        createdAt: message.created_at,
        readAt: message.read_at,
        isMine: true,
      },
    },
  });
});

const markConversationRead = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const row = await findConversationForViewer(id, req.user.id);
  if (!row) throw ApiError.notFound('Conversation not found');

  await db.prepare(
    'UPDATE messages SET read_at = ? WHERE conversation_id = ? AND sender_id != ? AND read_at IS NULL'
  ).run(nowIso(), id, req.user.id);

  res.json({ success: true, message: 'Conversation marked as read' });
});

module.exports = {
  listConversations,
  openConversation,
  getMessages,
  sendMessage,
  markConversationRead,
};
