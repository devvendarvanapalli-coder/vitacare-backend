'use strict';

const { verifyAccessToken } = require('../utils/jwt');
const { error } = require('../utils/response');
const { prisma } = require('../config/database');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return error(res, 'Authorization token required', 401);
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        role: true,
        isActive: true,
        membershipPlan: true,
        membershipExpiry: true,
      },
    });

    if (!user) {
      return error(res, 'User not found', 401);
    }

    if (!user.isActive) {
      return error(res, 'Account is deactivated', 403);
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return error(res, 'Access token expired', 401);
    }
    if (err.name === 'JsonWebTokenError') {
      return error(res, 'Invalid access token', 401);
    }
    next(err);
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return error(res, 'Not authenticated', 401);
    }
    if (!roles.includes(req.user.role)) {
      return error(res, 'Insufficient permissions', 403);
    }
    next();
  };
}

module.exports = { authenticate, authorize };
