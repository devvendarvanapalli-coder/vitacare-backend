'use strict';

const { validationResult } = require('express-validator');
const usersService = require('./users.service');
const { success, error } = require('../../utils/response');

async function getProfile(req, res, next) {
  try {
    const profile = await usersService.getProfile(req.user.id);
    return success(res, profile, 'Profile retrieved');
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return error(res, 'Validation failed', 422, errors.array());
    }
    const updated = await usersService.updateProfile(req.user.id, req.body);
    return success(res, updated, 'Profile updated');
  } catch (err) {
    next(err);
  }
}

async function listPatients(req, res, next) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const search = req.query.search || '';
    const result = await usersService.listPatients({ page, limit, search });
    return success(res, result, 'Patients retrieved');
  } catch (err) {
    next(err);
  }
}

async function getPatientById(req, res, next) {
  try {
    const patient = await usersService.getPatientById(req.params.id, req.user);
    return success(res, patient, 'Patient retrieved');
  } catch (err) {
    next(err);
  }
}

module.exports = { getProfile, updateProfile, listPatients, getPatientById };
