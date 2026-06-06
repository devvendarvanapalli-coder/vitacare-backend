'use strict';

const { validationResult } = require('express-validator');
const diabetesService = require('./diabetes.service');
const { success, error } = require('../../utils/response');

function resolvePatientId(req) {
  if (req.user.role !== 'PATIENT' && req.query.patientId) {
    return req.query.patientId;
  }
  return req.user.id;
}

async function getRecords(req, res, next) {
  try {
    const patientId = resolvePatientId(req);
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const { from, to } = req.query;
    const result = await diabetesService.getRecords(patientId, { page, limit, from, to });
    return success(res, result, 'Diabetes records retrieved');
  } catch (err) {
    next(err);
  }
}

async function getRecord(req, res, next) {
  try {
    const patientId = resolvePatientId(req);
    const record = await diabetesService.getRecord(req.params.id, patientId);
    return success(res, record, 'Record retrieved');
  } catch (err) {
    next(err);
  }
}

async function addRecord(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const patientId = req.user.role === 'PATIENT' ? req.user.id : (req.body.patientId || req.user.id);
    const record = await diabetesService.addRecord(patientId, req.body);
    return success(res, record, 'Diabetes record added', 201);
  } catch (err) {
    next(err);
  }
}

async function updateRecord(req, res, next) {
  try {
    const patientId = resolvePatientId(req);
    const record = await diabetesService.updateRecord(req.params.id, patientId, req.body);
    return success(res, record, 'Record updated');
  } catch (err) {
    next(err);
  }
}

async function getComplications(req, res, next) {
  try {
    const patientId = resolvePatientId(req);
    const data = await diabetesService.getComplications(patientId);
    return success(res, data, 'Complications data retrieved');
  } catch (err) {
    next(err);
  }
}

async function addComplications(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const patientId = req.user.role === 'PATIENT' ? req.user.id : (req.body.patientId || req.user.id);
    const data = await diabetesService.addComplications(patientId, req.body);
    return success(res, data, 'Complications record added', 201);
  } catch (err) {
    next(err);
  }
}

async function getAiRiskScore(req, res, next) {
  try {
    const patientId = resolvePatientId(req);
    const score = await diabetesService.getAiRiskScore(patientId);
    return success(res, score, 'AI risk score calculated');
  } catch (err) {
    next(err);
  }
}

async function getSummary(req, res, next) {
  try {
    const patientId = resolvePatientId(req);
    const summary = await diabetesService.getSummary(patientId);
    return success(res, summary, 'Summary retrieved');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRecords,
  getRecord,
  addRecord,
  updateRecord,
  getComplications,
  addComplications,
  getAiRiskScore,
  getSummary,
};
