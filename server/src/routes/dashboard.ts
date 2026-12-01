import { Router } from 'express';
import { Lead } from '../models/Lead';
import { TestRide } from '../models/TestRide';
import { asyncHandler } from '../middleware/errors';
import { requireAuth, requireRole } from '../middleware/auth';
import { getCached, setCached } from '../services/cache';

const router = Router();
router.use(requireAuth, requireRole('manager'));

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const cached = await getCached('dashboard');
    if (cached) return res.json(cached);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    const [byStage, bySalesperson, ridesToday, overdueFollowUps] = await Promise.all([
      Lead.aggregate([{ $group: { _id: '$stage', count: { $sum: 1 } } }]),
      Lead.aggregate([
        {
          $group: {
            _id: '$assignedTo',
            total: { $sum: 1 },
            won: { $sum: { $cond: [{ $eq: ['$stage', 'won'] }, 1, 0] } },
          },
        },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
        { $project: { _id: 0, name: { $ifNull: ['$user.name', 'Unassigned'] }, total: 1, won: 1 } },
        { $sort: { won: -1, total: -1 } },
      ]),
      TestRide.countDocuments({ scheduledAt: { $gte: startOfDay, $lt: endOfDay } }),
      Lead.countDocuments({ stage: { $nin: ['won', 'lost'] }, nextFollowUp: { $lt: new Date() } }),
    ]);

    const stageCounts = Object.fromEntries(byStage.map((s: { _id: string; count: number }) => [s._id, s.count]));
    const total = byStage.reduce((sum: number, s: { count: number }) => sum + s.count, 0);
    const won = stageCounts.won ?? 0;

    const result = {
      totalLeads: total,
      conversionRate: total ? Math.round((won / total) * 1000) / 10 : 0,
      stageCounts,
      bySalesperson,
      ridesToday,
      overdueFollowUps,
    };
    await setCached('dashboard', result, 60);
    return res.json(result);
  })
);

export default router;
