'use strict';

const { validationResult } = require('express-validator');
const service = require('./appointments.service');
const { success, error } = require('../../utils/response');

async function listAppointments(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const { status } = req.query;
    const result = await service.listAppointments(req.user.id, req.user.role, { page, limit, status });
    return success(res, result, 'Appointments retrieved');
  } catch (err) { next(err); }
}

async function createAppointment(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return error(res, 'Validation failed', 422, errors.array());
    const patientId = req.user.role === 'PATIENT' ? req.user.id : req.body.patientId;
    if (!patientId) return error(res, 'patientId is required', 400);
    const result = await service.createAppointment(patientId, req.body);
    return success(res, result, 'Appointment created', 201);
  } catch (err) { next(err); }
}

async function updateAppointment(req, res, next) {
  try {
    const result = await service.updateAppointment(req.params.id, req.user.id, req.user.role, req.body);
    return success(res, result, 'Appointment updated');
  } catch (err) { next(err); }
}

async function cancelAppointment(req, res, next) {
  try {
    const result = await service.cancelAppointment(req.params.id, req.user.id, req.user.role);
    return success(res, result, 'Appointment cancelled');
  } catch (err) { next(err); }
}

module.exports = { listAppointments, createAppointment, updateAppointment, cancelAppointment };
