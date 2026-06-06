'use strict';

const { prisma } = require('../../config/database');

async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true, name: true, age: true, gender: true, mobile: true,
      email: true, bloodGroup: true, address: true, role: true,
      membershipPlan: true, membershipExpiry: true, createdAt: true,
      updatedAt: true, patientProfile: true, doctorProfile: true,
    },
  });
  if (!user) {
    const err = new Error('User not found'); err.statusCode = 404; throw err;
  }
  return user;
}

async function updateProfile(userId, data) {
  const allowed = ['name', 'age', 'gender', 'bloodGroup', 'address', 'email'];
  const updateData = {};
  for (const key of allowed) {
    if (data[key] !== undefined) updateData[key] = data[key];
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true, name: true, age: true, gender: true, mobile: true,
      email: true, bloodGroup: true, address: true, role: true,
      membershipPlan: true, updatedAt: true,
    },
  });

  if (data.patientProfile) {
    const { primaryDiagnosis, emergencyContact, emergencyContactName, allergies, doctorId } = data.patientProfile;
    await prisma.patientProfile.upsert({
      where: { userId },
      create: { userId, primaryDiagnosis, emergencyContact, emergencyContactName, allergies, doctorId },
      update: { primaryDiagnosis, emergencyContact, emergencyContactName, allergies, doctorId },
    });
  }

  if (data.doctorProfile) {
    const { specialization, qualification, experience, licenseNumber } = data.doctorProfile;
    await prisma.doctorProfile.upsert({
      where: { userId },
      create: { userId, specialization, qualification, experience, licenseNumber },
      update: { specialization, qualification, experience, licenseNumber },
    });
  }

  return user;
}

async function listPatients({ page = 1, limit = 20, search = '' }) {
  const skip = (page - 1) * limit;
  const where = {
    role: 'PATIENT',
    ...(search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { mobile: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ],
    } : {}),
  };

  const [patients, total] = await Promise.all([
    prisma.user.findMany({
      where, skip, take: limit,
      select: {
        id: true, name: true, age: true, gender: true, mobile: true,
        email: true, bloodGroup: true, membershipPlan: true, isActive: true,
        createdAt: true, patientProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  return { patients, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function getPatientById(patientId, requestingUser) {
  const patient = await prisma.user.findUnique({
    where: { id: patientId, role: 'PATIENT' },
    select: {
      id: true, name: true, age: true, gender: true, mobile: true,
      email: true, bloodGroup: true, address: true, membershipPlan: true,
      isActive: true, createdAt: true, patientProfile: true,
      medications: { where: { isActive: true } },
    },
  });

  if (!patient) {
    const err = new Error('Patient not found'); err.statusCode = 404; throw err;
  }

  if (requestingUser.role === 'DOCTOR') {
    const profile = await prisma.patientProfile.findUnique({ where: { userId: patientId } });
    if (profile?.doctorId && profile.doctorId !== requestingUser.id) {
      const err = new Error('Access denied to this patient'); err.statusCode = 403; throw err;
    }
  }

  return patient;
}

module.exports = { getProfile, updateProfile, listPatients, getPatientById };
