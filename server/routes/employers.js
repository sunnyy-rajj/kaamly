const express = require('express');
const controller = require('../controllers/employerController');
const uploadController = require('../controllers/uploadController');
const { validate } = require('../utils/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

const profileSchema = {
  fullName: { minLength: 3, maxLength: 60, label: 'Contact person name' },
  phone: { type: 'phone', label: 'Phone number' },
  businessName: { maxLength: 100, label: 'Business name' },
  contactNumber: { type: 'phone', label: 'Business contact number' },
  address: { maxLength: 200, label: 'Address' },
  city: { maxLength: 60, label: 'City' },
  area: { maxLength: 80, label: 'Area' },
  pincode: { type: 'pincode', label: 'PIN code' },
  description: { maxLength: 1000, label: 'Business description' },
};

router.get('/me', authenticate, authorize('employer'), controller.getMyProfile);
router.put('/me', authenticate, authorize('employer'), validate(profileSchema), controller.updateMyProfile);
router.post('/me/verification', authenticate, authorize('employer'), controller.requestVerification);
router.post('/me/logo', authenticate, authorize('employer'), uploadImage, uploadController.uploadLogo);
router.get('/me/dashboard', authenticate, authorize('employer'), controller.getDashboard);

router.get('/:userId', controller.getPublicEmployer);

module.exports = router;
