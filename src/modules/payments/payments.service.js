'use strict';

const crypto = require('crypto');
const Razorpay = require('razorpay');
const { prisma } = require('../../config/database');

const MEMBERSHIP_PRICES = {
  FREE: 0,
  SILVER: 49900,
  GOLD: 99900,
  PLATINUM: 199900,
};

const MEMBERSHIP_DURATIONS_DAYS = {
  FREE: 0,
  SILVER: 30,
  GOLD: 90,
  PLATINUM: 365,
};

function getRazorpayInstance() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    const err = new Error('Razorpay credentials not configured');
    err.statusCode = 503;
    throw err;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

async function createOrder(userId, { planKey }) {
  const normalizedPlan = planKey?.toUpperCase();
  if (!MEMBERSHIP_PRICES[normalizedPlan]) {
    const err = new Error('Invalid plan. Choose from: SILVER, GOLD, PLATINUM');
    err.statusCode = 400;
    throw err;
  }

  if (normalizedPlan === 'FREE') {
    const err = new Error('FREE plan does not require payment');
    err.statusCode = 400;
    throw err;
  }

  const amount = MEMBERSHIP_PRICES[normalizedPlan];
  const razorpay = getRazorpayInstance();

  const order = await razorpay.orders.create({
    amount,
    currency: 'INR',
    receipt: `vitacare_${userId}_${Date.now()}`,
    notes: { userId, planKey: normalizedPlan },
  });

  const payment = await prisma.payment.create({
    data: {
      userId,
      planKey: normalizedPlan,
      amount: amount / 100,
      currency: 'INR',
      razorpayOrderId: order.id,
      status: 'PENDING',
    },
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    planKey: normalizedPlan,
    paymentId: payment.id,
  };
}

async function verifyPayment(userId, { razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expectedSignature !== razorpaySignature) {
    const err = new Error('Payment signature verification failed');
    err.statusCode = 400;
    throw err;
  }

  const payment = await prisma.payment.findFirst({
    where: { razorpayOrderId, userId },
  });

  if (!payment) {
    const err = new Error('Payment order not found');
    err.statusCode = 404;
    throw err;
  }

  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: { razorpayPaymentId, status: 'SUCCESS' },
  });

  const durationDays = MEMBERSHIP_DURATIONS_DAYS[payment.planKey] || 30;
  const membershipExpiry = new Date();
  membershipExpiry.setDate(membershipExpiry.getDate() + durationDays);

  await prisma.user.update({
    where: { id: userId },
    data: {
      membershipPlan: payment.planKey,
      membershipExpiry,
    },
  });

  return {
    payment: updatedPayment,
    membership: {
      plan: payment.planKey,
      expiry: membershipExpiry,
    },
  };
}

async function getHistory(userId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;
  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where: { userId },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.payment.count({ where: { userId } }),
  ]);

  return {
    payments,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  };
}

module.exports = { createOrder, verifyPayment, getHistory };
