import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/dealerdesk',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  redisUrl: process.env.REDIS_URL || '',
  kafkaBrokers: (process.env.KAFKA_BROKERS || '').split(',').filter(Boolean),
  llm: {
    url: process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions',
    key: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || 'gpt-4o-mini',
  },
};
