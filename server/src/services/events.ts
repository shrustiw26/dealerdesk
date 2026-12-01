import { Kafka, Producer } from 'kafkajs';
import { config } from '../config';

export const TOPICS = {
  LEAD_ASSIGNED: 'lead.assigned',
  LEAD_STAGE_CHANGED: 'lead.stage_changed',
  TEST_RIDE_SCHEDULED: 'test_ride.scheduled',
} as const;

// Kafka is optional: without KAFKA_BROKERS events are only logged.
let producer: Producer | null = null;

export async function initEvents(): Promise<void> {
  if (!config.kafkaBrokers.length) {
    console.log('[events] KAFKA_BROKERS not set, events will be logged only');
    return;
  }
  try {
    const kafka = new Kafka({ clientId: 'dealerdesk-api', brokers: config.kafkaBrokers });
    producer = kafka.producer();
    await producer.connect();
    console.log('[events] Kafka producer connected');
  } catch (err) {
    console.warn('[events] Kafka unavailable, events will be logged only:', (err as Error).message);
    producer = null;
  }
}

export async function publish(topic: string, payload: Record<string, unknown>): Promise<void> {
  const message = { ...payload, emittedAt: new Date().toISOString() };
  if (!producer) {
    console.log(`[events] ${topic}`, message);
    return;
  }
  try {
    await producer.send({ topic, messages: [{ value: JSON.stringify(message) }] });
  } catch (err) {
    console.warn(`[events] failed to publish ${topic}:`, (err as Error).message);
  }
}
