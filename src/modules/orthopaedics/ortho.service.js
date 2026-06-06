'use strict';

const { prisma } = require('../../config/database');

async function getRecords(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    prisma.orthoRecord.findMany({ where: { patientId }, skip, take: limit, orderBy: { recordedAt: 'desc' } }),
    prisma.orthoRecord.count({ where: { patientId } }),
  ]);
  return { records, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function addRecord(patientId, data) {
  const { painScore, rangeOfMotion, fractureUnionPercent, functionalStatus, xrayUrl, notes, recordedAt } = data;
  return prisma.orthoRecord.create({
    data: {
      patientId,
      painScore: painScore != null ? parseInt(painScore, 10) : null,
      rangeOfMotion: rangeOfMotion != null ? parseFloat(rangeOfMotion) : null,
      fractureUnionPercent: fractureUnionPercent != null ? parseFloat(fractureUnionPercent) : null,
      functionalStatus: functionalStatus || null,
      xrayUrl: xrayUrl || null,
      notes: notes || null,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
}

async function updateRecord(id, patientId, data) {
  const existing = await prisma.orthoRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.orthoRecord.update({ where: { id }, data });
}

async function deleteRecord(id, patientId) {
  const existing = await prisma.orthoRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.orthoRecord.delete({ where: { id } });
}

module.exports = { getRecords, addRecord, updateRecord, deleteRecord };
