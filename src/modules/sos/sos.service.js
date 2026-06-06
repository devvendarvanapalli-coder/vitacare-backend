'use strict';

const { prisma } = require('../../config/database');

async function triggerSos(patientId, { latitude, longitude, address, contacts }) {
  const event = await prisma.sosEvent.create({
    data: {
      patientId,
      latitude: latitude != null ? parseFloat(latitude) : null,
      longitude: longitude != null ? parseFloat(longitude) : null,
      address: address || null,
      contacts: contacts || [],
      triggeredAt: new Date(),
    },
  });

  console.log(`[SOS] Patient ${patientId} triggered SOS at ${latitude},${longitude}`);

  return event;
}

async function resolveSos(eventId, userId) {
  const event = await prisma.sosEvent.findFirst({
    where: { id: eventId, patientId: userId },
  });

  if (!event) {
    const err = new Error('SOS event not found');
    err.statusCode = 404;
    throw err;
  }

  if (event.resolvedAt) {
    const err = new Error('SOS event already resolved');
    err.statusCode = 400;
    throw err;
  }

  return prisma.sosEvent.update({
    where: { id: eventId },
    data: { resolvedAt: new Date() },
  });
}

async function getHistory(patientId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [events, total] = await Promise.all([
    prisma.sosEvent.findMany({
      where: { patientId },
      skip,
      take: limit,
      orderBy: { triggeredAt: 'desc' },
    }),
    prisma.sosEvent.count({ where: { patientId } }),
  ]);

  return {
    events,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  };
}

module.exports = { triggerSos, resolveSos, getHistory };
