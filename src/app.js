'use strict';

require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./modules/auth/auth.routes');
const usersRoutes = require('./modules/users/users.routes');
const diabetesRoutes = require('./modules/diabetes/diabetes.routes');
const vitaminDRoutes = require('./modules/vitaminD/vitaminD.routes');
const arthritisRoutes = require('./modules/arthritis/arthritis.routes');
const anemiaRoutes = require('./modules/anemia/anemia.routes');
const orthoRoutes = require('./modules/orthopaedics/ortho.routes');
const hairLossRoutes = require('./modules/hairLoss/hairLoss.routes');
const womensHealthRoutes = require('./modules/womensHealth/womensHealth.routes');
const complicationsRoutes = require('./modules/complications/complications.routes');
const sosRoutes = require('./modules/sos/sos.routes');
const appointmentsRoutes = require('./modules/appointments/appointments.routes');
const prescriptionsRoutes = require('./modules/prescriptions/prescriptions.routes');
const teleRoutes = require('./modules/teleconsultation/tele.routes');
const paymentsRoutes = require('./modules/payments/payments.routes');

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'VitaCare Plus API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/diabetes', diabetesRoutes);
app.use('/api/vitamind', vitaminDRoutes);
app.use('/api/arthritis', arthritisRoutes);
app.use('/api/anemia', anemiaRoutes);
app.use('/api/ortho', orthoRoutes);
app.use('/api/hair', hairLossRoutes);
app.use('/api/womens', womensHealthRoutes);
app.use('/api/complications', complicationsRoutes);
app.use('/api/sos', sosRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/prescriptions', prescriptionsRoutes);
app.use('/api/tele', teleRoutes);
app.use('/api/payments', paymentsRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

app.use(errorHandler);

module.exports = app;
