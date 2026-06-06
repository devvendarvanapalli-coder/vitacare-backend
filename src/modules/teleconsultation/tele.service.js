'use strict';

const crypto = require('crypto');
const { prisma } = require('../../config/database');

function buildAgoraToken(channelName, uid, role, expiresAt) {
  const appId = process.env.AGORA_APP_ID || 'dev-app-id';
  const appCertificate = process.env.AGORA_APP_CERTIFICATE || 'dev-certificate';

  const expireTimestamp = Math.floor(expiresAt.getTime() / 1000);
  const payload = `${appId}${channelName}${uid}${role}${expireTimestamp}`;
  const signature = crypto
    .createHmac('sha256', appCertificate)
    .update(payload)
    .digest('hex');

  const tokenBody = Buffer.from(
    JSON.stringify({ appId, channelName, uid, role, exp: expireTimestamp, sig: signature.slice(0, 32) })
  ).toString('base64');

  return `006${appId}${tokenBody}`;
}

async function generateToken(userId, { channelName, role = 'publisher', durationSeconds = 3600 }) {
  if (!channelName) {
    const err = new Error('channelName is required');
    err.statusCode = 400;
    throw err;
  }

  const expiresAt = new Date(Date.now() + durationSeconds * 1000);
  const uid = userId.replace(/-/g, '').slice(0, 10);

  const token = buildAgoraToken(channelName, uid, role, expiresAt);

  await prisma.agoraToken.create({
    data: { channelName, userId, token, expiresAt },
  });

  return { token, channelName, uid, expiresAt, appId: process.env.AGORA_APP_ID || 'dev-app-id' };
}

async function startSession(userId, { appointmentId, channelName }) {
  const appointment = await prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      type: 'VIDEO',
      status: 'SCHEDULED',
      OR: [{ patientId: userId }, { doctorId: userId }],
    },
  });

  if (!appointment) {
    const err = new Error('Valid scheduled video appointment not found');
    err.statusCode = 404;
    throw err;
  }

  const channel = channelName || `vitacare_${appointmentId}`;
  const tokenData = await generateToken(userId, { channelName: channel, durationSeconds: 7200 });

  return { ...tokenData, appointmentId };
}

async function endSession(sessionId, userId) {
  const appointment = await prisma.appointment.findFirst({
    where: {
      id: sessionId,
      OR: [{ patientId: userId }, { doctorId: userId }],
    },
  });

  if (!appointment) {
    const err = new Error('Session/appointment not found');
    err.statusCode = 404;
    throw err;
  }

  const updated = await prisma.appointment.update({
    where: { id: sessionId },
    data: { status: 'COMPLETED' },
  });

  await prisma.agoraToken.deleteMany({
    where: { channelName: `vitacare_${sessionId}` },
  });

  return updated;
}

module.exports = { generateToken, startSession, endSession };
