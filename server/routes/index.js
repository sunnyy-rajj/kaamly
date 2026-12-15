const express = require('express');

const router = express.Router();

router.get('/health', (req, res) => {
  const { driver, dbFile } = require('../database');
  res.json({
    success: true,
    data: { status: 'ok', driver, database: dbFile, time: new Date().toISOString() },
  });
});

router.use('/auth', require('./auth'));
router.use('/workers', require('./workers'));
router.use('/employers', require('./employers'));
router.use('/jobs', require('./jobs'));
router.use('/applications', require('./applications'));
router.use('/saved-jobs', require('./savedJobs'));
router.use('/notifications', require('./notifications'));
router.use('/messages', require('./messages'));
router.use('/reviews', require('./reviews'));
router.use('/reports', require('./reports'));
router.use('/admin', require('./admin'));
router.use('/meta', require('./meta'));

module.exports = router;
