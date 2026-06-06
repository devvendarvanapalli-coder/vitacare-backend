'use strict';

const { prisma } = require('../../config/database');

async function listAppointments(userId, role, { page = 1, limit = 20, status } = {}) {
  const skip = (page - 1) * limit;
  const where = {
    ...(role === 'PATIENT' ? { patientId: userId } : {}),
    ...(role === 'DOCTOR' ? { doctorId: userId } : {}),
    ...(status ? { status: status.toUpperCase() } : {}),
  };

  const [appointments, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { scheduledAt: 'asc' },
      include: {
        patient: { select: { id: true, name: true, mobile: true, email: true } },
        doctor: { select: { id: true, name: true, doctorProfile: { select: { specialization: true } } } },
      },
    }),
    prisma.appointment.count({ where }),
  ]);

  return { appointments, pagination: { total, page, limit, pages: Math.ceil(total / limit) } };
}

async function createAppointment(patientId, { doctorId, scheduledAt, type, notes }) {
  if (!doctorId || !scheduledAt) {
    const err = new Error('doctorId and scheduledAt are required');
    err.statusCode = 400;
    throw err;
  }

  const doctor = await prisma.user.findFirst({ where: { id: doctorId, role: 'DOCTOR' } });
  if (!doctor) {
    const err = new Error('Doctor not found');
    err.statusCode = 404;
    throw err;
  }

  return prisma.appointment.create({
    data: {
      patientId,
      doctorId,
      scheduledAt: new Date(scheduledAt),
      type: type?.toUpperCase() === 'VIDEO' ? 'VIDEO' : 'IN_PERSON',
      notes: notes || null,
    },
    include: {
      doctor: { select: { id: true, name: true } },
      patient: { select: { id: true, name: true } },
    },
  });
}

async function updateAppointment(id, userId, role, data) {
  const where = role === 'PATIENT' ? { id, patientId: userId } : { id, doctorId: userId };
  const appointment = await prisma.appointment.findFirst({ where });
  if (!appointment) { const err = new Error('Appointment not found'); err.statusCode = 404; throw err; }

  const { status, notes, scheduledAt } = data;
  const updateData = {};
  if (status) updateData.status = status.toUpperCase();
  if (notes !== undefined) updateData.notes = notes;
  if (scheduledAt) updateData.scheduledAt = new Date(scheduledAt);

  return prisma.appointment.update({ where: { id }, data: updateData });
}

async function cancelAppointment(id, userId, role) {
  const where = role === 'ADMIN'
    ? { id }
    : role === 'PATIENT'
    ? { id, patientId: userId }
    : { id, doctorId: userId };

  const appointment = await prisma.appointment.findFirst({ where });
  if (!appointment) { const err = new Error('Appointment not found'); err.statusCode = 404; throw err; }

  return prisma.appointment.update({ where: { id }, data: { status: 'CANCELLED' } });
}

module.exports = { listAppointments, createAppointment, updateAppointment, cancelAppointment };
