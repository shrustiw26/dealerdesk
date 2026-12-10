import { Kafka, Producer, Consumer } from 'kafkajs';
import { config } from '../config';
import { handleEvent, EventPayload } from './notifications';

export const TOPICS = {
  LEAD_ASSIGNED: 'lead.assigned',
  LEAD_STAGE_CHANGED: 'lead.stage_changed',
  TEST_RIDE_SCHEDULED: 'test_ride.scheduled',
} as const;

const ALL_TOPICS = Object.values(TOPICS);
const MAX_ATTEMPTS = 3;

// Kafka is optional. Without KAFKA_BROKERS, events are logged and handled in-process,
// so notifications still work on a laptop with no Kafka running.
let kafka: Kafka | null = null;
let producer: Producer | null = null;
let consumer: Consumer | null = null;

function getKafka(): Kafka | null {
  if (!config.kafkaBrokers.length) return null;
  if (!kafka) kafka = new Kafka({ clientId: 'dealerdesk-api', brokers: config.kafkaBrokers });
  return kafka;
}

export async function initEvents(): Promise<void> {
  const k = getKafka();
  if (!k) {
    console.log('[events] KAFKA_BROKERS not set, events will be handled in-process');
    return;
  }
  try {
    producer = k.producer();
    await producer.connect();
    console.log('[events] Kafka producer connected');
  } catch (err) {
    console.warn('[events] Kafka unavailable, events will be handled in-process:', (err as Error).message);
    producer = null;
  }
}

async function handleWithRetry(topic: string, payload: EventPayload): Promise<void> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      await handleEvent(topic, payload);
      return;
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) {
        // A real system would send this to a dead-letter topic; here it is logged and skipped
        // so one bad message never blocks the rest of the queue.
        console.error(`[events] giving up on ${topic} after ${attempt} attempts:`, (err as Error).message);
        return;
      }
      await new Promise((r) => setTimeout(r, 200 * attempt));
    }
  }
}

export async function publish(topic: string, payload: Record<string, unknown>): Promise<void> {
  const message = { ...payload, emittedAt: new Date().toISOString() };
  if (producer) {
    try {
      // Keying by lead keeps all events for one lead in order on the same partition.
      await producer.send({ topic, messages: [{ key: String(payload.leadId ?? ''), value: JSON.stringify(message) }] });
      return;
    } catch (err) {
      console.warn(`[events] failed to publish ${topic}, handling in-process:`, (err as Error).message);
    }
  } else {
    console.log(`[events] ${topic}`, message);
  }
  // No Kafka (or it failed): handle the event directly so the user is still notified.
  await handleWithRetry(topic, message);
}

/** Starts the notification consumer. Returns false when Kafka isn't configured or reachable. */
export async function startNotificationConsumer(): Promise<boolean> {
  const k = getKafka();
  if (!k) return false;
  try {
    consumer = k.consumer({ groupId: 'dealerdesk-notifications' });
    await consumer.connect();
    for (const topic of ALL_TOPICS) {
      await consumer.subscribe({ topic, fromBeginning: false });
    }
    await consumer.run({
      eachMessage: async ({ topic, message }) => {
        if (!message.value) return;
        let payload: EventPayload;
        try {
          payload = JSON.parse(message.value.toString());
        } catch {
          console.error(`[events] skipping malformed message on ${topic}`);
          return;
        }
        await handleWithRetry(topic, payload);
      },
    });
    console.log('[events] Notification consumer running');
    return true;
  } catch (err) {
    console.warn('[events] Notification consumer not started:', (err as Error).message);
    consumer = null;
    return false;
  }
}

export async function stopEvents(): Promise<void> {
  await Promise.allSettled([consumer?.disconnect(), producer?.disconnect()]);
}
