'use strict';

const { validationResult } = require('express-validator');
const paymentsService = require('./payments.service');
const { success, error } = require('../../utils/response');

async function createOrder(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const result = await paymentsService.createOrder(req.user.id, req.body);
    return success(res, result, 'Order created', 201);
  } catch (err) {
    next(err);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const result = await paymentsService.verifyPayment(req.user.id, req.body);
    return success(res, result, 'Payment verified and membership activated');
  } catch (err) {
    next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const result = await paymentsService.getHistory(req.user.id, { page, limit });
    return success(res, result, 'Payment history retrieved');
  } catch (err) {
    next(err);
  }
}

module.exports = { createOrder, verifyPayment, getHistory };
