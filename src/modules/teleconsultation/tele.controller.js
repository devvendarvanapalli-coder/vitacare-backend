'use strict';

const { validationResult } = require('express-validator');
const teleService = require('./tele.service');
const { success, error } = require('../../utils/response');

async function generateToken(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const result = await teleService.generateToken(req.user.id, req.body);
    return success(res, result, 'Agora token generated');
  } catch (err) {
    next(err);
  }
}

async function startSession(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const result = await teleService.startSession(req.user.id, req.body);
    return success(res, result, 'Teleconsultation session started');
  } catch (err) {
    next(err);
  }
}

async function endSession(req, res, next) {
  try {
    const result = await teleService.endSession(req.params.id, req.user.id);
    return success(res, result, 'Session ended');
  } catch (err) {
    next(err);
  }
}

module.exports = { generateToken, startSession, endSession };
