import { Lead } from '../models/Lead';
import { User } from '../models/User';
import { Notification, NotificationType } from '../models/Notification';
import { emitToUser } from './realtime';

export interface EventPayload {
  leadId?: string;
  assignedTo?: string;
  from?: string;
  to?: string;
  at?: string | Date;
  by?: string;
  emittedAt?: string;
  [key: string]: unknown;
}

export interface NotificationDraft {
  user: string;
  type: NotificationType;
  message: string;
  link: string;
}

export interface NotificationContext {
  lead: { id: string; customerName: string; model: string; assignedTo?: string | null };
  managerIds: string[];
  actorName?: string;
}

/**
 * Pure function: decides who is notified about an event and what they see.
 * Kept free of database calls so it can be unit tested.
 */
export function buildNotifications(topic: string, payload: EventPayload, ctx: NotificationContext): NotificationDraft[] {
  const { lead } = ctx;
  const link = `/leads/${lead.id}`;
  const notSelf = (userId?: string | null) => Boolean(userId) && userId !== payload.by;

  switch (topic) {
    case 'lead.assigned': {
      const assignee = payload.assignedTo;
      if (!assignee || !notSelf(assignee)) return [];
      return [
        {
          user: assignee,
          type: 'lead_assigned',
          message: `New lead assigned to you: ${lead.customerName} (${lead.model})`,
          link,
        },
      ];
    }
    case 'test_ride.scheduled': {
      const owner = lead.assignedTo;
      if (!owner || !notSelf(owner)) return [];
      const when = payload.at ? new Date(payload.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'soon';
      return [
        {
          user: owner,
          type: 'test_ride_scheduled',
          message: `Test ride booked for ${lead.customerName} (${lead.model}) on ${when}`,
          link,
        },
      ];
    }
    case 'lead.stage_changed': {
      if (payload.to !== 'won' && payload.to !== 'lost') return [];
      const outcome = payload.to === 'won' ? 'Won' : 'Lost';
      const by = ctx.actorName ? ` by ${ctx.actorName}` : '';
      return ctx.managerIds.filter((id) => notSelf(id)).map((managerId) => ({
        user: managerId,
        type: 'lead_closed' as const,
        message: `${lead.customerName} (${lead.model}) marked ${outcome}${by}`,
        link,
      }));
    }
    default:
      return [];
  }
}

/**
 * Handles one domain event: loads what it needs, saves notifications and pushes them live.
 * Called by the Kafka consumer, or directly by `publish` when Kafka isn't configured.
 * Safe to run twice for the same event (idempotent via the unique eventKey index).
 */
export async function handleEvent(topic: string, payload: EventPayload): Promise<number> {
  if (!payload.leadId) return 0;
  const lead = await Lead.findById(payload.leadId).lean();
  if (!lead) return 0;

  const [managers, actor] = await Promise.all([
    User.find({ role: 'manager' }, '_id').lean(),
    payload.by ? User.findById(payload.by, 'name').lean() : null,
  ]);

  const drafts = buildNotifications(topic, payload, {
    lead: {
      id: String(lead._id),
      customerName: lead.customerName,
      model: lead.model,
      assignedTo: lead.assignedTo ? String(lead.assignedTo) : null,
    },
    managerIds: managers.map((m) => String(m._id)),
    actorName: actor?.name,
  });

  const eventKey = `${topic}:${payload.leadId}:${payload.emittedAt ?? ''}`;
  let created = 0;
  for (const draft of drafts) {
    try {
      const doc = await Notification.create({ ...draft, eventKey });
      created += 1;
      emitToUser(draft.user, 'notification:new', doc.toJSON());
    } catch (err) {
      // Duplicate delivery of the same event: already notified, skip it.
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  return created;
}
