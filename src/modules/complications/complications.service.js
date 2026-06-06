'use strict';

const { prisma } = require('../../config/database');

async function getAll(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    prisma.diabetesComplications.findMany({ where: { patientId }, skip, take: limit, orderBy: { recordedAt: 'desc' } }),
    prisma.diabetesComplications.count({ where: { patientId } }),
  ]);
  return { records, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function getLatest(patientId) {
  return prisma.diabetesComplications.findFirst({ where: { patientId }, orderBy: { recordedAt: 'desc' } });
}

module.exports = { getAll, getLatest };
