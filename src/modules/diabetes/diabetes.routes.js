'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./diabetes.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();

router.use(authenticate);

router.get('/records', controller.getRecords);

router.get('/records/:id', controller.getRecord);

router.post(
  '/records',
  [
    body('hba1c').optional().isFloat({ min: 0, max: 25 }).withMessage('HbA1c must be between 0 and 25'),
    body('fastingBS').optional().isFloat({ min: 0 }).withMessage('Fasting blood sugar must be positive'),
    body('ppbs').optional().isFloat({ min: 0 }).withMessage('PPBS must be positive'),
    body('weight').optional().isFloat({ min: 0 }).withMessage('Weight must be positive'),
    body('systolicBP').optional().isInt({ min: 50, max: 300 }).withMessage('Invalid systolic BP'),
    body('diastolicBP').optional().isInt({ min: 30, max: 200 }).withMessage('Invalid diastolic BP'),
    body('medicationAdherence')
      .optional()
      .isIn(['adherent', 'non-adherent', 'partial'])
      .withMessage('medicationAdherence must be adherent, non-adherent, or partial'),
    body('recordedAt').optional().isISO8601().withMessage('Invalid date format'),
  ],
  controller.addRecord
);

router.put('/records/:id', controller.updateRecord);

router.get('/complications', controller.getComplications);

router.post(
  '/complications',
  [
    body('retinopathyGrade').optional().isInt({ min: 0, max: 4 }).withMessage('Grade must be 0-4'),
    body('eGFR').optional().isFloat({ min: 0 }).withMessage('eGFR must be positive'),
    body('uacr').optional().isFloat({ min: 0 }).withMessage('UACR must be positive'),
    body('ldl').optional().isFloat({ min: 0 }),
    body('hdl').optional().isFloat({ min: 0 }),
    body('triglycerides').optional().isFloat({ min: 0 }),
    body('totalCholesterol').optional().isFloat({ min: 0 }),
    body('neuropathyPresent').optional().isBoolean(),
  ],
  controller.addComplications
);

router.get('/ai-score', controller.getAiRiskScore);

router.get('/summary', controller.getSummary);

module.exports = router;
