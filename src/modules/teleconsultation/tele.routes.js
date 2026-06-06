'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./tele.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();

router.use(authenticate);

router.post(
  '/generate-token',
  [
    body('channelName').trim().notEmpty().withMessage('channelName is required'),
    body('role').optional().isIn(['publisher', 'subscriber']).withMessage('role must be publisher or subscriber'),
    body('durationSeconds').optional().isInt({ min: 300, max: 86400 }).withMessage('Duration must be 300-86400 seconds'),
  ],
  controller.generateToken
);

router.post(
  '/start-session',
  [
    body('appointmentId').notEmpty().withMessage('appointmentId is required'),
    body('channelName').optional().trim(),
  ],
  controller.startSession
);

router.put('/end-session/:id', controller.endSession);

module.exports = router;
