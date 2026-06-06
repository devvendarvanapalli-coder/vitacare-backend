'use strict';

const { prisma } = require('../../config/database');

async function listPrescriptions(userId, role, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const where = role === 'PATIENT' ? { patientId: userId } : role === 'DOCTOR' ? { doctorId: userId } : {};

  const [prescriptions, total] = await Promise.all([
    prisma.prescription.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        patient: { select: { id: true, name: true } },
        doctor: { select: { id: true, name: true } },
      },
    }),
    prisma.prescription.count({ where }),
  ]);

  return { prescriptions, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function createPrescription(doctorId, { patientId, medications, notes }) {
  if (!patientId || !medications) {
    const err = new Error('patientId and medications are required');
    err.statusCode = 400;
    throw err;
  }

  return prisma.prescription.create({
    data: { doctorId, patientId, medications, notes: notes || null },
    include: {
      patient: { select: { id: true, name: true } },
      doctor: { select: { id: true, name: true } },
    },
  });
}

async function getPrescription(id, userId, role) {
  const where = role === 'PATIENT' ? { id, patientId: userId } : role === 'DOCTOR' ? { id, doctorId: userId } : { id };
  const prescription = await prisma.prescription.findFirst({
    where,
    include: {
      patient: { select: { id: true, name: true } },
      doctor: { select: { id: true, name: true } },
    },
  });

  if (!prescription) {
    const err = new Error('Prescription not found');
    err.statusCode = 404;
    throw err;
  }
  return prescription;
}

module.exports = { listPrescriptions, createPrescription, getPrescription };
