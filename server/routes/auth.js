const express = require('express');
const controller = require('../controllers/authController');
const otpController = require('../controllers/otpAuthController');
const { validate } = require('../utils/validate');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const registerSchema = {
  role: { required: true, type: 'enum', values: ['worker', 'employer'], label: 'Account type' },
  fullName: { required: true, minLength: 3, maxLength: 60, label: 'Full name' },
  email: { required: true, type: 'email', label: 'Email address' },
  password: { required: true, minLength: 6, maxLength: 72, label: 'Password' },
  phone: { required: true, type: 'phone', label: 'Phone number' },
  language: { type: 'enum', values: ['en', 'hi', 'kn'], default: 'en' },
  // 6-digit code that proves the person owns the email address.
  token: { minLength: 6, maxLength: 6, label: '6-digit code' },
};

const loginSchema = {
  email: { required: true, type: 'email', label: 'Email address' },
  password: { required: true, minLength: 6, maxLength: 72, label: 'Password' },
};

const updateMeSchema = {
  fullName: { minLength: 3, maxLength: 60, label: 'Full name' },
  phone: { type: 'phone', label: 'Phone number' },
  language: { type: 'enum', values: ['en', 'hi', 'kn'], label: 'Language' },
};

const passwordSchema = {
  currentPassword: { required: true, minLength: 6, maxLength: 72, label: 'Current password' },
  newPassword: { required: true, minLength: 6, maxLength: 72, label: 'New password' },
};

const emailOnlySchema = {
  email: { required: true, type: 'email', label: 'Email address' },
  purpose: { type: 'enum', values: ['login', 'register'], default: 'login' },
};

const otpVerifySchema = {
  email: { required: true, type: 'email', label: 'Email address' },
  token: { required: true, minLength: 6, maxLength: 6, label: '6-digit code' },
  role: { type: 'enum', values: ['worker', 'employer'], label: 'Account type' },
  fullName: { minLength: 3, maxLength: 60, label: 'Full name' },
};

router.get('/otp/status', otpController.status);
router.post('/otp/send', validate(emailOnlySchema), otpController.sendOtp);
router.post('/otp/verify', validate(otpVerifySchema), otpController.verifyOtp);

router.post('/register', validate(registerSchema), controller.register);
router.post('/login', validate(loginSchema), controller.login);
router.get('/me', authenticate, controller.me);
router.put('/me', authenticate, validate(updateMeSchema), controller.updateMe);
router.put('/password', authenticate, validate(passwordSchema), controller.updatePassword);
router.delete('/me', authenticate, validate({ password: { required: true, label: 'Password' } }), controller.deleteAccount);

module.exports = router;
