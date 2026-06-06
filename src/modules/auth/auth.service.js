'use strict';

const bcrypt = require('bcryptjs');
const { prisma } = require('../../config/database');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../../utils/jwt');

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12', 10);

async function register({ name, mobile, email, password, role, age, gender, bloodGroup, address, specialization, qualification, experience, licenseNumber }) {
  const existingMobile = await prisma.user.findUnique({ where: { mobile } });
  if (existingMobile) {
    const err = new Error('Mobile number already registered');
    err.statusCode = 409;
    throw err;
  }

  if (email) {
    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      const err = new Error('Email already registered');
      err.statusCode = 409;
      throw err;
    }
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const allowedRoles = ['PATIENT', 'DOCTOR'];
  const userRole = allowedRoles.includes(role?.toUpperCase()) ? role.toUpperCase() : 'PATIENT';

  const user = await prisma.user.create({
    data: {
      name,
      mobile,
      email: email || null,
      password: hashedPassword,
      role: userRole,
      age: age ? parseInt(age, 10) : null,
      gender: gender || null,
      bloodGroup: bloodGroup || null,
      address: address || null,
    },
    select: {
      id: true,
      name: true,
      mobile: true,
      email: true,
      role: true,
      membershipPlan: true,
      createdAt: true,
    },
  });

  if (userRole === 'PATIENT') {
    await prisma.patientProfile.create({ data: { userId: user.id } });
  } else if (userRole === 'DOCTOR') {
    await prisma.doctorProfile.create({
      data: {
        userId: user.id,
        specialization: specialization || null,
        qualification: qualification || null,
        experience: experience ? parseInt(experience, 10) : null,
        licenseNumber: licenseNumber || null,
      },
    });
  }

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

  return { user, accessToken, refreshToken };
}

async function login({ mobile, email, password }) {
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        mobile ? { mobile } : undefined,
        email ? { email } : undefined,
      ].filter(Boolean),
    },
  });

  if (!user) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  if (!user.isActive) {
    const err = new Error('Account is deactivated');
    err.statusCode = 403;
    throw err;
  }

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

  return {
    user: {
      id: user.id,
      name: user.name,
      mobile: user.mobile,
      email: user.email,
      role: user.role,
      membershipPlan: user.membershipPlan,
    },
    accessToken,
    refreshToken,
  };
}

async function refresh(token) {
  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    const err = new Error('Invalid or expired refresh token');
    err.statusCode = 401;
    throw err;
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });

  if (!user || user.refreshToken !== token) {
    const err = new Error('Refresh token revoked or not found');
    err.statusCode = 401;
    throw err;
  }

  if (!user.isActive) {
    const err = new Error('Account deactivated');
    err.statusCode = 403;
    throw err;
  }

  const newAccessToken = generateAccessToken(user.id, user.role);
  const newRefreshToken = generateRefreshToken(user.id);

  await prisma.user.update({ where: { id: user.id }, data: { refreshToken: newRefreshToken } });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

async function logout(userId) {
  await prisma.user.update({ where: { id: userId }, data: { refreshToken: null } });
}

async function me(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      age: true,
      gender: true,
      mobile: true,
      email: true,
      bloodGroup: true,
      address: true,
      role: true,
      membershipPlan: true,
      membershipExpiry: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      patientProfile: true,
      doctorProfile: true,
    },
  });

  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  return user;
}

module.exports = { register, login, refresh, logout, me };
