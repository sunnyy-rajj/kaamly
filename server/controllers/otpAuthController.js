/**
 * Email one-time-code login.
 *
 * Supabase Auth sends and checks the 6-digit code. When the code is correct we
 * find (or create) the matching row in our own users table, then issue the same
 * JWT the password login uses. Nothing else in the app changes.
 */
const crypto = require('crypto');

const { db } = require('../database');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { hashPassword } = require('../utils/password');
const { buildSession } = require('./authController');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const supabaseAuth = require('../services/supabaseAuthService');

const RESEND_SECONDS = 60;
const MAX_SENDS_PER_HOUR = 5;

/** Small in-memory guard so one address cannot spam the mailer. */
const sendLog = new Map();

function sendTimes(email) {
  const cutoff = Date.now() - 60 * 60 * 1000;
  return (sendLog.get(email) || []).filter((time) => time > cutoff);
}

async function findUserByEmail(email) {
  return (await db.prepare('SELECT * FROM users WHERE email = ?').get(email)) || null;
}

const status = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { enabled: supabaseAuth.isConfigured(), resendSeconds: RESEND_SECONDS },
  });
});

const sendOtp = asyncHandler(async (req, res) => {
  const { email, purpose } = req.validated;
  const existing = await findUserByEmail(email);

  // Do not spend a mail on an address that already has an account.
  if (purpose === 'register' && existing) {
    throw ApiError.conflict('An account with this email already exists. Try signing in instead.');
  }

  const recent = sendTimes(email);
  const last = recent[recent.length - 1];

  if (last && Date.now() - last < RESEND_SECONDS * 1000) {
    const wait = Math.ceil((RESEND_SECONDS * 1000 - (Date.now() - last)) / 1000);
    throw new ApiError(429, `Please wait ${wait} seconds before asking for a new code.`);
  }

  if (recent.length >= MAX_SENDS_PER_HOUR) {
    throw new ApiError(429, 'Too many codes for this email. Try again in an hour.');
  }

  const result = await supabaseAuth.sendEmailCode(email);
  sendLog.set(email, [...recent, Date.now()]);

  res.json({
    success: true,
    message: 'Code sent. Check your inbox.',
    data: {
      email,
      isNewUser: !existing,
      expiresInSeconds: result.expiresInSeconds,
      resendSeconds: RESEND_SECONDS,
    },
  });
});

const verifyOtp = asyncHandler(async (req, res) => {
  const { email, token, role, fullName } = req.validated;

  // Supabase checks the digits and proves the person owns this inbox.
  const verified = await supabaseAuth.verifyEmailCode(email, token);

  let row = await findUserByEmail(verified.email);
  let isNewUser = false;

  if (!row) {
    const accountRole = role || 'worker';
    if (accountRole === 'admin') {
      throw ApiError.forbidden('Admin accounts cannot be created from the public site');
    }

    const name = (fullName || '').trim() || verified.email.split('@')[0];
    // Email-code users get a random password: they sign in with codes, and the
    // password column must stay non-null for the password login query to work.
    const passwordHash = await hashPassword(crypto.randomBytes(24).toString('hex'));

    const inserted = await db
      .prepare(
        `INSERT INTO users (email, password_hash, role, full_name, language)
         VALUES (?, ?, ?, ?, 'en')`
      )
      .run(verified.email, passwordHash, accountRole, name);

    const userId = Number(inserted.lastInsertRowid);

    if (accountRole === 'worker') {
      await db.prepare('INSERT INTO worker_profiles (user_id) VALUES (?)').run(userId);
    } else {
      await db.prepare(
        'INSERT INTO employer_profiles (user_id, business_name, contact_number) VALUES (?, NULL, NULL)'
      ).run(userId);
    }

    await createNotification(userId, {
      type: 'welcome',
      title: 'Welcome to KAAMLY',
      body:
        accountRole === 'worker'
          ? 'Complete your profile and skills to start getting matched with jobs near you.'
          : 'Complete your business profile and post your first job to find workers.',
      link: accountRole === 'worker' ? '/worker/profile' : '/employer/profile',
    });

    await logActivity({
      userId,
      action: 'user.registered',
      description: `${name} registered as ${accountRole} with an email code`,
      entityType: 'user',
      entityId: userId,
    });

    isNewUser = true;
    row = await findUserByEmail(verified.email);
  }

  if (row.status === 'blocked') {
    throw ApiError.forbidden('This account has been blocked. Please contact KAAMLY support.');
  }

  await logActivity({
    userId: row.id,
    action: 'user.login',
    description: `${row.full_name} signed in with an email code`,
    entityType: 'user',
    entityId: row.id,
  });

  res.json({ success: true, data: { ...(await buildSession(row.id)), isNewUser } });
});

module.exports = { status, sendOtp, verifyOtp };
