'use strict';

const { prisma } = require('../../config/database');

async function getRecords(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    prisma.vitaminDRecord.findMany({ where: { patientId }, skip, take: limit, orderBy: { recordedAt: 'desc' } }),
    prisma.vitaminDRecord.count({ where: { patientId } }),
  ]);
  return { records, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function addRecord(patientId, data) {
  const { serumVitD, calcium, phosphorus, bonePainScore, muscleStrengthScore, notes, recordedAt } = data;
  return prisma.vitaminDRecord.create({
    data: {
      patientId,
      serumVitD: serumVitD != null ? parseFloat(serumVitD) : null,
      calcium: calcium != null ? parseFloat(calcium) : null,
      phosphorus: phosphorus != null ? parseFloat(phosphorus) : null,
      bonePainScore: bonePainScore != null ? parseInt(bonePainScore, 10) : null,
      muscleStrengthScore: muscleStrengthScore != null ? parseInt(muscleStrengthScore, 10) : null,
      notes: notes || null,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
}

async function updateRecord(id, patientId, data) {
  const existing = await prisma.vitaminDRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.vitaminDRecord.update({ where: { id }, data });
}

async function deleteRecord(id, patientId) {
  const existing = await prisma.vitaminDRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.vitaminDRecord.delete({ where: { id } });
}

module.exports = { getRecords, addRecord, updateRecord, deleteRecord };
