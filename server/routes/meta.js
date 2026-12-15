const express = require('express');
const controller = require('../controllers/metaController');
const { validate } = require('../utils/validate');
const contactController = require('../controllers/contactController');

const router = express.Router();

router.get('/categories', controller.getCategories);
router.get('/skills', controller.getSkills);
router.get('/locations', controller.getLocations);
router.get('/stats', controller.getStats);

router.post(
  '/contact',
  validate({
    name: { required: true, minLength: 2, maxLength: 80, label: 'Name' },
    email: { required: true, type: 'email', label: 'Email address' },
    phone: { type: 'phone', label: 'Phone number' },
    subject: { required: true, minLength: 3, maxLength: 120, label: 'Subject' },
    message: { required: true, minLength: 10, maxLength: 1000, label: 'Message' },
  }),
  contactController.sendContactMessage
);

module.exports = router;
