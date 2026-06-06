'use strict';

const { Router } = require('express');
const { body } = require('express-validator');
const controller = require('./payments.controller');
const { authenticate } = require('../../middleware/auth');

const router = Router();

router.use(authenticate);

router.post(
  '/create-order',
  [
    body('planKey')
      .notEmpty()
      .withMessage('planKey is required')
      .isIn(['SILVER', 'GOLD', 'PLATINUM', 'silver', 'gold', 'platinum'])
      .withMessage('planKey must be SILVER, GOLD, or PLATINUM'),
  ],
  controller.createOrder
);

router.post(
  '/verify',
  [
    body('razorpayOrderId').notEmpty().withMessage('razorpayOrderId is required'),
    body('razorpayPaymentId').notEmpty().withMessage('razorpayPaymentId is required'),
    body('razorpaySignature').notEmpty().withMessage('razorpaySignature is required'),
  ],
  controller.verifyPayment
);

router.get('/history', controller.getHistory);

module.exports = router;
