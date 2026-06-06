'use strict';

const service = require('./womensHealth.service');
const { success } = require('../../utils/response');

function resolvePatientId(req) {
  return req.user.role !== 'PATIENT' && req.query.patientId ? req.query.patientId : req.user.id;
}

async function getRecords(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    return success(res, await service.getRecords(resolvePatientId(req), { page, limit }), '[WomensHealth] Records retrieved');
  } catch (err) { next(err); }
}

async function addRecord(req, res, next) {
  try {
    const patientId = req.user.role === 'PATIENT' ? req.user.id : (req.body.patientId || req.user.id);
    return success(res, await service.addRecord(patientId, req.body), 'Record added', 201);
  } catch (err) { next(err); }
}

async function updateRecord(req, res, next) {
  try {
    return success(res, await service.updateRecord(req.params.id, resolvePatientId(req), req.body), 'Record updated');
  } catch (err) { next(err); }
}

async function deleteRecord(req, res, next) {
  try {
    await service.deleteRecord(req.params.id, resolvePatientId(req));
    return success(res, null, 'Record deleted');
  } catch (err) { next(err); }
}

module.exports = { getRecords, addRecord, updateRecord, deleteRecord };
