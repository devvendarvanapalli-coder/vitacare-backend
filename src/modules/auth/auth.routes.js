'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./auth.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('mobile')
      .trim()
      .notEmpty()
      .withMessage('Mobile number is required')
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Enter a valid 10-digit Indian mobile number'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
    body('email').optional().isEmail().withMessage('Enter a valid email'),
    body('role')
      .optional()
      .isIn(['PATIENT', 'DOCTOR'])
      .withMessage('Role must be PATIENT or DOCTOR'),
    body('age').optional().isInt({ min: 0, max: 120 }).withMessage('Invalid age'),
  ],
  controller.register
);

router.post(
  '/login',
  [
    body().custom((_, { req }) => {
      if (!req.body.mobile && !req.body.email) {
        throw new Error('Mobile or email is required');
      }
      return true;
    }),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  controller.login
);

router.post('/refresh', controller.refreshToken);

router.post('/logout', authenticate, controller.logout);

router.get('/me', authenticate, controller.me);

module.exports = router;
