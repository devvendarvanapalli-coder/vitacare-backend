'use strict';

const { prisma } = require('../../config/database');

async function getRecords(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    prisma.anemiaRecord.findMany({ where: { patientId }, skip, take: limit, orderBy: { recordedAt: 'desc' } }),
    prisma.anemiaRecord.count({ where: { patientId } }),
  ]);
  return { records, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function addRecord(patientId, data) {
  const { hemoglobin, ferritin, b12, folate, rbcCount, mcv, notes, recordedAt } = data;
  return prisma.anemiaRecord.create({
    data: {
      patientId,
      hemoglobin: hemoglobin != null ? parseFloat(hemoglobin) : null,
      ferritin: ferritin != null ? parseFloat(ferritin) : null,
      b12: b12 != null ? parseFloat(b12) : null,
      folate: folate != null ? parseFloat(folate) : null,
      rbcCount: rbcCount != null ? parseFloat(rbcCount) : null,
      mcv: mcv != null ? parseFloat(mcv) : null,
      notes: notes || null,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
}

async function updateRecord(id, patientId, data) {
  const existing = await prisma.anemiaRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.anemiaRecord.update({ where: { id }, data });
}

async function deleteRecord(id, patientId) {
  const existing = await prisma.anemiaRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.anemiaRecord.delete({ where: { id } });
}

module.exports = { getRecords, addRecord, updateRecord, deleteRecord };
