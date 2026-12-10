import express from 'express';
import cors from 'cors';
import { config } from './config';
import authRoutes from './routes/auth';
import leadRoutes from './routes/leads';
import testRideRoutes from './routes/testRides';
import dashboardRoutes from './routes/dashboard';
import notificationRoutes from './routes/notifications';
import { errorHandler } from './middleware/errors';

export const app = express();

app.use(cors({ origin: config.clientUrl }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/test-rides', testRideRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Not found' }));
app.use(errorHandler);
