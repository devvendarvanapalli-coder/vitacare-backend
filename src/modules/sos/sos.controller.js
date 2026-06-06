'use strict';

const { validationResult } = require('express-validator');
const sosService = require('./sos.service');
const { success, error } = require('../../utils/response');

async function triggerSos(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const event = await sosService.triggerSos(req.user.id, req.body);
    return success(res, event, 'SOS triggered', 201);
  } catch (err) {
    next(err);
  }
}

async function resolveSos(req, res, next) {
  try {
    const event = await sosService.resolveSos(req.params.id, req.user.id);
    return success(res, event, 'SOS resolved');
  } catch (err) {
    next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const result = await sosService.getHistory(req.user.id, { page, limit });
    return success(res, result, 'SOS history retrieved');
  } catch (err) {
    next(err);
  }
}

module.exports = { triggerSos, resolveSos, getHistory };
