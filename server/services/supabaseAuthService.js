/**
 * Thin wrapper around Supabase Auth (GoTrue) for the email one-time-code login.
 *
 * Only the public anon key is needed: it can send a code and check it, but it
 * cannot read or change other users. The app keeps its own user table, so a
 * successful check here only proves the person owns the email address.
 */
const config = require('../config');
const ApiError = require('../utils/ApiError');

const baseUrl = String(config.supabaseUrl || '').replace(/\/+$/, '');
const anonKey = config.supabaseAnonKey;
const serviceKey = config.supabaseServiceKey;

function isConfigured() {
  return Boolean(baseUrl && anonKey);
}

/** Turns Supabase's error payloads into short messages a worker can read. */
function friendlyMessage(status, payload) {
  const raw = String(
    payload?.msg || payload?.message || payload?.error_description || payload?.error || ''
  );

  if (status === 429) return 'Too many attempts. Please wait a minute and try again.';
  if (/rate limit|too many/i.test(raw)) return 'Too many attempts. Please wait a minute and try again.';
  if (/invalid.*email|email.*invalid/i.test(raw)) return 'Enter a valid email address';
  if (/expired/i.test(raw) && /invalid|correct|token/i.test(raw)) {
    return 'This code is not correct, or it has expired. Check the digits or ask for a new code.';
  }
  if (/expired/i.test(raw)) return 'This code has expired. Ask for a new one.';
  if (/token|otp|code/i.test(raw)) return 'This code is not correct. Check the digits and try again.';
  return raw || 'Email sign-in is not available right now. Please try again.';
}

async function request(path, { method = 'POST', body, accessToken } = {}) {
  if (!isConfigured()) {
    throw new ApiError(503, 'Email sign-in is not set up on this server yet.');
  }

  let response;
  try {
    response = await fetch(`${baseUrl}/auth/v1${path}`, {
      method,
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken || anonKey}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new ApiError(502, 'Could not reach the email service. Check your connection and try again.');
  }

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (error) {
      payload = null;
    }
  }

  if (!response.ok) {
    const status = response.status === 429 ? 429 : response.status >= 500 ? 502 : 400;
    throw new ApiError(status, friendlyMessage(response.status, payload));
  }

  return payload;
}

/** Admin call with the service key: it can create and confirm auth users. */
async function adminRequest(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${baseUrl}/auth/v1/admin${path}`, {
      method,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    return { ok: false, payload: null };
  }

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (error) {
      payload = null;
    }
  }

  return { ok: response.ok, payload };
}

/** Finds the Supabase Auth user that matches an email address exactly. */
async function findAuthUser(email) {
  const wanted = email.toLowerCase();

  for (let page = 1; page <= 10; page += 1) {
    const { ok, payload } = await adminRequest(`/users?page=${page}&per_page=200`);
    if (!ok) return null;

    const users = payload?.users || [];
    const match = users.find((user) => String(user.email || '').toLowerCase() === wanted);
    if (match) return match;
    if (users.length < 200) return null;
  }

  return null;
}

/**
 * Supabase sends a "Confirm your email address" link, not a 6-digit code, when
 * the address is still unconfirmed. So we confirm the auth user first, then ask
 * for the code. The code is still required here before anyone can sign in.
 */
async function ensureConfirmedUser(email) {
  const existing = await findAuthUser(email);

  if (existing) {
    if (!existing.email_confirmed_at) {
      await adminRequest(`/users/${existing.id}`, { method: 'PUT', body: { email_confirm: true } });
    }
    return true;
  }

  const created = await adminRequest('/users', {
    method: 'POST',
    body: { email, email_confirm: true },
  });

  return created.ok;
}

/** Sends a 6-digit sign-in code. Supabase creates the account on first use. */
async function sendEmailCode(email) {
  // With a service key we confirm the user first, so the mail always shows the
  // code. Without one, let Supabase create the user and hope the mail has it.
  let createUser = true;
  if (serviceKey) {
    const confirmed = await ensureConfirmedUser(email);
    createUser = !confirmed;
  }

  await request('/otp', { body: { email, create_user: createUser } });
  return { expiresInSeconds: 600 };
}

/** Checks a code with Supabase and confirms the session it returns. */
async function verifyEmailCode(email, token) {
  const session = await request('/verify', { body: { email, token, type: 'email' } });

  if (!session || !session.access_token) {
    throw ApiError.badRequest('This code is not correct. Check the digits and try again.');
  }

  // Confirm the token is a real, live session before we trust the email.
  const user = await request('/user', { method: 'GET', accessToken: session.access_token });

  if (!user || !user.email) {
    throw ApiError.unauthorized('We could not confirm this sign-in. Please try again.');
  }

  return { email: String(user.email).toLowerCase(), accessToken: session.access_token };
}

module.exports = { isConfigured, sendEmailCode, verifyEmailCode };
