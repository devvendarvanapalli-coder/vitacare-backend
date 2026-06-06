'use strict';

const jwt = require('jsonwebtoken');

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'vitacare-access-secret-change-in-production';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'vitacare-refresh-secret-change-in-production';
const ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '15m';
const REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';

function generateAccessToken(userId, role) {
  return jwt.sign({ sub: userId, role }, ACCESS_SECRET, {
    expiresIn: ACCESS_EXPIRY,
    issuer: 'vitacare-plus',
  });
}

function generateRefreshToken(userId) {
  return jwt.sign({ sub: userId }, REFRESH_SECRET, {
    expiresIn: REFRESH_EXPIRY,
    issuer: 'vitacare-plus',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET, { issuer: 'vitacare-plus' });
}

function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET, { issuer: 'vitacare-plus' });
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
