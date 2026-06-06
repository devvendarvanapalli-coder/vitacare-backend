'use strict';

const { prisma } = require('../../config/database');

async function getRecords(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    prisma.hairLossRecord.findMany({ where: { patientId }, skip, take: limit, orderBy: { recordedAt: 'desc' } }),
    prisma.hairLossRecord.count({ where: { patientId } }),
  ]);
  return { records, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function addRecord(patientId, data) {
  const { densityPercent, photoUrl, treatment, notes, recordedAt } = data;
  return prisma.hairLossRecord.create({
    data: {
      patientId,
      densityPercent: densityPercent != null ? parseFloat(densityPercent) : null,
      photoUrl: photoUrl || null,
      treatment: treatment || null,
      notes: notes || null,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
}

async function updateRecord(id, patientId, data) {
  const existing = await prisma.hairLossRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.hairLossRecord.update({ where: { id }, data });
}

async function deleteRecord(id, patientId) {
  const existing = await prisma.hairLossRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.hairLossRecord.delete({ where: { id } });
}

module.exports = { getRecords, addRecord, updateRecord, deleteRecord };
