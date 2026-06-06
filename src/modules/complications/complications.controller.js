'use strict';

const service = require('./complications.service');
const { success } = require('../../utils/response');

function resolvePatientId(req) {
  return req.user.role !== 'PATIENT' && req.query.patientId ? req.query.patientId : req.user.id;
}

async function getAll(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    return success(res, await service.getAll(resolvePatientId(req), { page, limit }), 'Complications retrieved');
  } catch (err) { next(err); }
}

async function getLatest(req, res, next) {
  try {
    return success(res, await service.getLatest(resolvePatientId(req)), 'Latest complication data retrieved');
  } catch (err) { next(err); }
}

module.exports = { getAll, getLatest };
