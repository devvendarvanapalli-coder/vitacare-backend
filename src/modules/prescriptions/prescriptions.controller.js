'use strict';

const { validationResult } = require('express-validator');
const service = require('./prescriptions.service');
const { success, error } = require('../../utils/response');

async function listPrescriptions(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    return success(res, await service.listPrescriptions(req.user.id, req.user.role, { page, limit }), 'Prescriptions retrieved');
  } catch (err) { next(err); }
}

async function createPrescription(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return error(res, 'Validation failed', 422, errors.array());
    const result = await service.createPrescription(req.user.id, req.body);
    return success(res, result, 'Prescription created', 201);
  } catch (err) { next(err); }
}

async function getPrescription(req, res, next) {
  try {
    return success(res, await service.getPrescription(req.params.id, req.user.id, req.user.role), 'Prescription retrieved');
  } catch (err) { next(err); }
}

module.exports = { listPrescriptions, createPrescription, getPrescription };
