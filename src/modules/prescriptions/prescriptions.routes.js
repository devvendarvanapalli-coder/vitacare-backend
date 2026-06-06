'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./prescriptions.controller');
const { authenticate, authorize } = require('../../middleware/auth');

const router = Router();
router.use(authenticate);

router.get('/', controller.listPrescriptions);
router.get('/:id', controller.getPrescription);

router.post(
  '/',
  authorize('DOCTOR', 'ADMIN'),
  [
    body('patientId').notEmpty().withMessage('patientId is required'),
    body('medications').notEmpty().withMessage('medications are required'),
  ],
  controller.createPrescription
);

module.exports = router;
