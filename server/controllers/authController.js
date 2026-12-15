const { db, nowIso } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { mapUser } = require('../utils/mappers');
const {
  getWorkerBundle,
  getEmployerBundle,
  calculateEmployerCompletion,
} = require('../services/profileService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const supabaseAuth = require('../services/supabaseAuthService');

/** Builds the payload returned by register/login/me so the client has one shape. */
async function buildSession(userId) {
  const user = await db
    .prepare(
      'SELECT id, email, role, full_name, phone, avatar_url, language, status, created_at, updated_at FROM users WHERE id = ?'
    )
    .get(userId);

  if (!user) throw ApiError.notFound('Account not found');

  const base = { token: signToken(user), user: mapUser(user) };

  if (user.role === 'worker') {
    const bundle = await getWorkerBundle(user.id);
    return {
      ...base,
      profile: bundle.profile,
      skills: bundle.skills,
      rating: bundle.rating,
      completion: bundle.completion,
    };
  }

  if (user.role === 'employer') {
    const bundle = await getEmployerBundle(user.id);
    return {
      ...base,
      profile: bundle.profile,
      rating: bundle.rating,
      jobCounts: bundle.jobCounts,
      completion: calculateEmployerCompletion(bundle.user, bundle.profile),
    };
  }

  return { ...base, profile: null, skills: [] };
}

const register = asyncHandler(async (req, res) => {
  const { role, fullName, email, password, phone, language, token } = req.validated;

  if (role === 'admin') {
    throw ApiError.forbidden('Admin accounts cannot be created from the public site');
  }

  const existing = await db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    throw ApiError.conflict('An account with this email already exists. Try signing in instead.');
  }

  // Supabase checks the digits, so only the owner of the inbox can register.
  if (supabaseAuth.isConfigured()) {
    if (!token) {
      throw ApiError.badRequest('Enter the 6-digit code we sent to your email address.');
    }

    const verified = await supabaseAuth.verifyEmailCode(email, token);
    if (verified.email !== email) {
      throw ApiError.badRequest('That code was sent to a different email address. Ask for a new code.');
    }
  }

  const passwordHash = await hashPassword(password);

  const result = await db
    .prepare(
      `INSERT INTO users (email, password_hash, role, full_name, phone, language)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(email, passwordHash, role, fullName, phone || null, language || 'en');

  const userId = Number(result.lastInsertRowid);

  if (role === 'worker') {
    await db.prepare('INSERT INTO worker_profiles (user_id) VALUES (?)').run(userId);
  } else {
    await db.prepare(
      'INSERT INTO employer_profiles (user_id, business_name, contact_number) VALUES (?, ?, ?)'
    ).run(userId, null, phone || null);
  }

  await createNotification(userId, {
    type: 'welcome',
    title: 'Welcome to KAAMLY',
    body:
      role === 'worker'
        ? 'Complete your profile and skills to start getting matched with jobs near you.'
        : 'Complete your business profile and post your first job to find workers.',
    link: role === 'worker' ? '/worker/profile' : '/employer/profile',
  });

  await logActivity({
    userId,
    action: 'user.registered',
    description: `${fullName} registered as ${role}`,
    entityType: 'user',
    entityId: userId,
  });

  res.status(201).json({ success: true, data: await buildSession(userId) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated;

  const row = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!row) throw ApiError.unauthorized('Email or password is incorrect');

  const passwordMatches = await comparePassword(password, row.password_hash);
  if (!passwordMatches) throw ApiError.unauthorized('Email or password is incorrect');

  if (row.status === 'blocked') {
    throw ApiError.forbidden('This account has been blocked. Please contact KAAMLY support.');
  }

  await logActivity({
    userId: row.id,
    action: 'user.login',
    description: `${row.full_name} signed in`,
    entityType: 'user',
    entityId: row.id,
  });

  res.json({ success: true, data: await buildSession(row.id) });
});

const me = asyncHandler(async (req, res) => {
  const session = await buildSession(req.user.id);
  res.json({ success: true, data: session });
});

const updateMe = asyncHandler(async (req, res) => {
  const { fullName, phone, language } = req.validated;
  const updates = [];
  const params = [];

  if (fullName !== undefined) {
    updates.push('full_name = ?');
    params.push(fullName);
  }
  if (phone !== undefined) {
    updates.push('phone = ?');
    params.push(phone);
  }
  if (language !== undefined) {
    updates.push('language = ?');
    params.push(language);
  }

  if (updates.length === 0) throw ApiError.badRequest('Nothing to update');

  updates.push('updated_at = ?');
  params.push(nowIso(), req.user.id);

  await db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);

  res.json({ success: true, message: 'Account updated', data: await buildSession(req.user.id) });
});

const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validated;

  const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  const matches = await comparePassword(currentPassword, row.password_hash);
  if (!matches) throw ApiError.badRequest('Current password is incorrect');

  const passwordHash = await hashPassword(newPassword);
  await db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    passwordHash,
    nowIso(),
    req.user.id
  );

  res.json({ success: true, message: 'Password changed successfully' });
});

const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.validated;
  const row = await db.prepare('SELECT password_hash, role FROM users WHERE id = ?').get(req.user.id);

  if (row.role === 'admin') throw ApiError.forbidden('Admin accounts cannot be deleted here');

  const matches = await comparePassword(password, row.password_hash);
  if (!matches) throw ApiError.badRequest('Password is incorrect');

  await db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);

  await logActivity({
    userId: null,
    action: 'user.deleted',
    description: `${req.user.fullName} deleted their account`,
    entityType: 'user',
    entityId: req.user.id,
  });

  res.json({ success: true, message: 'Your account has been deleted' });
});

module.exports = { register, login, me, updateMe, updatePassword, deleteAccount, buildSession };
