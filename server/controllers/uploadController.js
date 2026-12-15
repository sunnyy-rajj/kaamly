const { db, nowIso } = require('../database');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { removeUploadedFile } = require('../middleware/upload');

/** Profile photo for a worker or employer account. */
const uploadAvatar = asyncHandler(async (req, res) => {
  const previous = req.user.avatarUrl;

  await db.prepare('UPDATE users SET avatar_url = ?, updated_at = ? WHERE id = ?').run(
    req.file.url,
    nowIso(),
    req.user.id
  );

  removeUploadedFile(previous);

  res.json({
    success: true,
    message: 'Photo updated',
    data: { avatarUrl: req.file.url },
  });
});

/** Business logo for an employer profile. */
const uploadLogo = asyncHandler(async (req, res) => {
  const profile = await db.prepare('SELECT logo_url FROM employer_profiles WHERE user_id = ?').get(req.user.id);
  if (!profile) throw ApiError.notFound('Employer profile not found');

  await db.prepare('UPDATE employer_profiles SET logo_url = ?, updated_at = ? WHERE user_id = ?').run(
    req.file.url,
    nowIso(),
    req.user.id
  );

  removeUploadedFile(profile.logo_url);

  res.json({
    success: true,
    message: 'Logo updated',
    data: { logoUrl: req.file.url },
  });
});

module.exports = { uploadAvatar, uploadLogo };
