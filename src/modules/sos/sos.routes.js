'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./sos.controller');
const { authenticate, authorize } = require('../../middleware/auth');

const router = Router();

router.use(authenticate);
router.use(authorize('PATIENT'));

router.post(
  '/trigger',
  [
    body('latitude').optional().isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
    body('longitude').optional().isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
    body('contacts').optional().isArray().withMessage('contacts must be an array'),
  ],
  controller.triggerSos
);

router.put('/resolve/:id', controller.resolveSos);

router.get('/history', controller.getHistory);

module.exports = router;
