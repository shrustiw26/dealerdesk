import { Router } from 'express';
import { z } from 'zod';
import { FilterQuery } from 'mongoose';
import { Lead, LEAD_STAGES, LeadDoc } from '../models/Lead';
import { asyncHandler } from '../middleware/errors';
import { requireAuth, requireRole } from '../middleware/auth';
import { getCached, setCached, invalidate } from '../services/cache';
import { publish, TOPICS } from '../services/events';
import { generateLeadInsight } from '../services/ai';
import { broadcastLeadsChanged } from '../services/realtime';

/** Escapes user input before it is used in a RegExp, so search text can't inject patterns. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  customerName: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().or(z.literal('')),
  model: z.string().min(1),
  source: z.enum(['walk_in', 'website', 'phone', 'referral']).optional(),
  budget: z.number().positive().optional(),
  nextFollowUp: z.coerce.date().optional(),
  assignedTo: z.string().optional(),
});

const updateSchema = createSchema.partial().extend({
  stage: z.enum(LEAD_STAGES).optional(),
});

/** Salespeople only see their own leads; managers see everything. */
function scopeFilter(req: Express.Request): FilterQuery<LeadDoc> {
  return req.user?.role === 'manager' ? {} : { assignedTo: req.user?.id };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { stage, q } = req.query as { stage?: string; q?: string };
    const cacheKey = `leads:${req.user!.id}:${stage ?? 'all'}:${q ?? ''}`;
    const cached = await getCached(cacheKey);
    if (cached) return res.json(cached);

    const filter: FilterQuery<LeadDoc> = { ...scopeFilter(req) };
    if (stage) filter.stage = stage;
    if (q) {
      const pattern = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ customerName: pattern }, { phone: pattern }];
    }

    const leads = await Lead.find(filter).populate('assignedTo', 'name').sort({ updatedAt: -1 }).limit(200);
    await setCached(cacheKey, leads, 30);
    return res.json(leads);
  })
);

router.get(
  '/follow-ups/due',
  asyncHandler(async (req, res) => {
    const leads = await Lead.find({
      ...scopeFilter(req),
      stage: { $nin: ['won', 'lost'] },
      nextFollowUp: { $lte: new Date() },
    }).sort({ nextFollowUp: 1 });
    res.json(leads);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const lead = await Lead.findOne({ _id: req.params.id, ...scopeFilter(req) })
      .populate('assignedTo', 'name')
      .populate('activities.by', 'name');
    if (!lead) return res.status(404).json({ message: 'Lead not found' });
    return res.json(lead);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = createSchema.parse(req.body);
    // Salespeople create leads for themselves; managers can assign to anyone.
    const assignedTo = req.user!.role === 'manager' && body.assignedTo ? body.assignedTo : req.user!.id;
    const lead = await Lead.create({ ...body, assignedTo });
    await invalidate('leads:');
    await invalidate('dashboard');
    await publish(TOPICS.LEAD_ASSIGNED, { leadId: lead.id, assignedTo: String(assignedTo), by: req.user!.id });
    broadcastLeadsChanged(String(assignedTo));
    res.status(201).json(lead);
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const body = updateSchema.parse(req.body);
    if (body.assignedTo && req.user!.role !== 'manager') {
      return res.status(403).json({ message: 'Only managers can reassign leads' });
    }
    const before = await Lead.findOne({ _id: req.params.id, ...scopeFilter(req) });
    if (!before) return res.status(404).json({ message: 'Lead not found' });

    const lead = await Lead.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
    await invalidate('leads:');
    await invalidate('dashboard');

    if (body.stage && body.stage !== before.stage) {
      await publish(TOPICS.LEAD_STAGE_CHANGED, { leadId: before.id, from: before.stage, to: body.stage, by: req.user!.id });
    }
    if (body.assignedTo && body.assignedTo !== String(before.assignedTo)) {
      await publish(TOPICS.LEAD_ASSIGNED, { leadId: before.id, assignedTo: body.assignedTo, by: req.user!.id });
      // The previous owner's board must drop the lead too.
      broadcastLeadsChanged(before.assignedTo ? String(before.assignedTo) : null);
    }
    broadcastLeadsChanged(lead?.assignedTo ? String(lead.assignedTo) : null);
    return res.json(lead);
  })
);

router.post(
  '/:id/activities',
  asyncHandler(async (req, res) => {
    const { note } = z.object({ note: z.string().min(1) }).parse(req.body);
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, ...scopeFilter(req) },
      { $push: { activities: { note, by: req.user!.id, at: new Date() } } },
      { new: true }
    );
    if (!lead) return res.status(404).json({ message: 'Lead not found' });
    await invalidate('leads:');
    broadcastLeadsChanged(lead.assignedTo ? String(lead.assignedTo) : null);
    return res.json(lead);
  })
);

router.post(
  '/:id/insight',
  asyncHandler(async (req, res) => {
    const lead = await Lead.findOne({ _id: req.params.id, ...scopeFilter(req) }).lean();
    if (!lead) return res.status(404).json({ message: 'Lead not found' });
    const insight = await generateLeadInsight({
      customerName: lead.customerName,
      model: lead.model,
      stage: lead.stage,
      source: lead.source,
      budget: lead.budget,
      nextFollowUp: lead.nextFollowUp,
      activities: lead.activities?.map((a) => ({ note: a.note, at: a.at })),
    });
    return res.json(insight);
  })
);

router.delete(
  '/:id',
  requireRole('manager'),
  asyncHandler(async (req, res) => {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });
    await invalidate('leads:');
    await invalidate('dashboard');
    broadcastLeadsChanged(lead.assignedTo ? String(lead.assignedTo) : null);
    return res.status(204).end();
  })
);

export default router;
