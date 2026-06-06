'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./appointments.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', controller.listAppointments);

router.post(
  '/',
  [
    body('doctorId').notEmpty().withMessage('doctorId is required'),
    body('scheduledAt').isISO8601().withMessage('scheduledAt must be a valid ISO date'),
    body('type').optional().isIn(['IN_PERSON', 'VIDEO']),
  ],
  controller.createAppointment
);

router.put('/:id', controller.updateAppointment);

router.delete('/:id', controller.cancelAppointment);

module.exports = router;
