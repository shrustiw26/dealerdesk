import { Router } from 'express';
import { z } from 'zod';
import { TestRide } from '../models/TestRide';
import { Lead } from '../models/Lead';
import { asyncHandler } from '../middleware/errors';
import { requireAuth } from '../middleware/auth';
import { invalidate } from '../services/cache';
import { publish, TOPICS } from '../services/events';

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
    const lead = await Lead.findById(body.lead);
    if (!lead) return res.status(404).json({ message: 'Lead not found' });

    const ride = await TestRide.create({ ...body, createdBy: req.user!.id });
    // Moving the lead forward keeps the pipeline board in sync.
    if (lead.stage === 'new' || lead.stage === 'contacted') {
      lead.stage = 'test_ride';
      await lead.save();
    }
    await invalidate('leads:');
    await invalidate('dashboard');
    await publish(TOPICS.TEST_RIDE_SCHEDULED, { rideId: ride.id, leadId: lead.id, at: body.scheduledAt });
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
