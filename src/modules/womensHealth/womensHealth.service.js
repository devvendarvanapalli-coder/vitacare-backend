'use strict';

const { prisma } = require('../../config/database');

async function getRecords(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    prisma.womensHealthRecord.findMany({ where: { patientId }, skip, take: limit, orderBy: { recordedAt: 'desc' } }),
    prisma.womensHealthRecord.count({ where: { patientId } }),
  ]);
  return { records, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function addRecord(patientId, data) {
  const {
    cycleLength, lastPeriodDate, tsh, t3, t4, lh, fsh, prolactin,
    oestradiol, amh, pcosRisk, notes, recordedAt,
  } = data;
  return prisma.womensHealthRecord.create({
    data: {
      patientId,
      cycleLength: cycleLength != null ? parseInt(cycleLength, 10) : null,
      lastPeriodDate: lastPeriodDate ? new Date(lastPeriodDate) : null,
      tsh: tsh != null ? parseFloat(tsh) : null,
      t3: t3 != null ? parseFloat(t3) : null,
      t4: t4 != null ? parseFloat(t4) : null,
      lh: lh != null ? parseFloat(lh) : null,
      fsh: fsh != null ? parseFloat(fsh) : null,
      prolactin: prolactin != null ? parseFloat(prolactin) : null,
      oestradiol: oestradiol != null ? parseFloat(oestradiol) : null,
      amh: amh != null ? parseFloat(amh) : null,
      pcosRisk: pcosRisk || null,
      notes: notes || null,
      recordedAt: recordedAt ? new Date(recordedAt) : new Date(),
    },
  });
}

async function updateRecord(id, patientId, data) {
  const existing = await prisma.womensHealthRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.womensHealthRecord.update({ where: { id }, data });
}

async function deleteRecord(id, patientId) {
  const existing = await prisma.womensHealthRecord.findFirst({ where: { id, patientId } });
  if (!existing) { const err = new Error('Record not found'); err.statusCode = 404; throw err; }
  return prisma.womensHealthRecord.delete({ where: { id } });
}

module.exports = { getRecords, addRecord, updateRecord, deleteRecord };
