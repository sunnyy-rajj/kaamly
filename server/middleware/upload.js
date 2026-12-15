const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const config = require('../config');
const ApiError = require('../utils/ApiError');

fs.mkdirSync(config.uploadDir, { recursive: true });

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const storage = multer.diskStorage({
  destination: (req, file, callback) => callback(null, config.uploadDir),
  filename: (req, file, callback) => {
    const extension = ALLOWED_TYPES[file.mimetype] || '.jpg';
    const unique = crypto.randomBytes(8).toString('hex');
    callback(null, `${Date.now()}-${unique}${extension}`);
  },
});

const uploader = multer({
  storage,
  limits: { fileSize: config.maxUploadBytes },
  fileFilter: (req, file, callback) => {
    if (!ALLOWED_TYPES[file.mimetype]) {
      return callback(ApiError.badRequest('Please upload a JPG, PNG, WEBP or GIF image'));
    }
    return callback(null, true);
  },
});

/** Single image field named "image". */
const uploadImage = (req, res, next) => {
  uploader.single('image')(req, res, (error) => {
    if (error) return next(error);
    if (!req.file) return next(ApiError.badRequest('Please choose an image to upload'));
    req.file.url = `/uploads/${path.basename(req.file.filename)}`;
    return next();
  });
};

/** Removes an older uploaded file when it lives inside the uploads folder. */
function removeUploadedFile(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  const filePath = path.join(config.uploadDir, path.basename(url));
  fs.promises.unlink(filePath).catch(() => {});
}

module.exports = { uploadImage, removeUploadedFile };
