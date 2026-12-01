import mongoose from 'mongoose';
import { app } from './app';
import { config } from './config';
import { initEvents } from './services/events';

async function start() {
  await mongoose.connect(config.mongoUri);
  console.log('[db] MongoDB connected');
  await initEvents();
  app.listen(config.port, () => console.log(`[api] DealerDesk API running on http://localhost:${config.port}`));
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
