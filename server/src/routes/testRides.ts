import { Router } from 'express';
import { z } from 'zod';
import { TestRide } from '../models/TestRide';
import { Lead } from '../models/Lead';
import { asyncHandler } from '../middleware/errors';
import { requireAuth } from '../middleware/auth';
import { invalidate } from '../services/cache';
import { publish, TOPICS } from '../services/events';
import { broadcastLeadsChanged } from '../services/realtime';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { from, to } = req.query as { from?: string; to?: string };
    const filter: Record<string, unknown> = {};
    if (from || to) {
      filter.scheduledAt = {
        ...(from ? { $gte: new Date(from) } : {}),
        ...(to ? { $lte: new Date(to) } : {}),
      };
    }
    if (req.user!.role !== 'manager') filter.createdBy = req.user!.id;
    const rides = await TestRide.find(filter).populate('lead', 'customerName phone').sort({ scheduledAt: 1 });
    res.json(rides);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = z
      .object({ lead: z.string(), model: z.string().min(1), scheduledAt: z.coerce.date() })
      .parse(req.body);
    // Salespeople can only book rides for their own leads; managers for any lead.
    const leadFilter = req.user!.role === 'manager' ? { _id: body.lead } : { _id: body.lead, assignedTo: req.user!.id };
    const lead = await Lead.findOne(leadFilter);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    const ride = await TestRide.create({ ...body, createdBy: req.user!.id });
    // Moving the lead forward keeps the pipeline board in sync.
    const previousStage = lead.stage;
    if (lead.stage === 'new' || lead.stage === 'contacted') {
      lead.stage = 'test_ride';
      await lead.save();
      await publish(TOPICS.LEAD_STAGE_CHANGED, { leadId: lead.id, from: previousStage, to: 'test_ride', by: req.user!.id });
    }
    await invalidate('leads:');
    await invalidate('dashboard');
    await publish(TOPICS.TEST_RIDE_SCHEDULED, { rideId: ride.id, leadId: lead.id, at: body.scheduledAt, by: req.user!.id });
    broadcastLeadsChanged(lead.assignedTo ? String(lead.assignedTo) : null);
    return res.status(201).json(ride);
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        status: z.enum(['scheduled', 'completed', 'no_show', 'cancelled']).optional(),
        feedback: z.string().optional(),
        scheduledAt: z.coerce.date().optional(),
      })
      .parse(req.body);
    const ride = await TestRide.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
    if (!ride) return res.status(404).json({ message: 'Test ride not found' });
    await invalidate('dashboard');
    return res.json(ride);
  })
);

export default router;
