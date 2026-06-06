'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./users.controller');
const { authenticate, authorize } = require('../../middleware/auth');

const router = Router();

router.use(authenticate);

router.get('/profile', controller.getProfile);

router.put(
  '/profile',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('age').optional().isInt({ min: 0, max: 120 }).withMessage('Invalid age'),
    body('gender').optional().isIn(['MALE', 'FEMALE', 'OTHER']).withMessage('Invalid gender'),
    body('email').optional().isEmail().withMessage('Invalid email'),
    body('bloodGroup')
      .optional()
      .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
      .withMessage('Invalid blood group'),
  ],
  controller.updateProfile
);

router.get('/patients', authorize('DOCTOR', 'ADMIN'), controller.listPatients);

router.get('/patients/:id', authorize('DOCTOR', 'ADMIN'), controller.getPatientById);

module.exports = router;
