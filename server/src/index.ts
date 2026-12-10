import http from 'http';
import mongoose from 'mongoose';
import { app } from './app';
import { config } from './config';
import { initEvents, startNotificationConsumer, stopEvents } from './services/events';
import { initRealtime } from './services/realtime';

async function start() {
  await mongoose.connect(config.mongoUri);
  console.log('[db] MongoDB connected');

  const server = http.createServer(app);
  initRealtime(server);

  await initEvents();
  // The consumer runs inside the API so it can push notifications over Socket.IO.
  // It could also run as its own process and scale separately.
  await startNotificationConsumer();

  server.listen(config.port, () => console.log(`[api] DealerDesk API running on http://localhost:${config.port}`));

  const shutdown = async () => {
    console.log('[api] shutting down');
    await stopEvents();
    server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
