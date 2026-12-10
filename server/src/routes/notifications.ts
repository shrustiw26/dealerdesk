import { Router } from 'express';
import { Notification } from '../models/Notification';
import { asyncHandler } from '../middleware/errors';
import { requireAuth } from '../middleware/auth';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [items, unread] = await Promise.all([
      Notification.find({ user: req.user!.id }).sort({ createdAt: -1 }).limit(20),
      Notification.countDocuments({ user: req.user!.id, read: false }),
    ]);
    res.json({ items, unread });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user!.id }, { read: true }, { new: true });
    if (!n) return res.status(404).json({ message: 'Notification not found' });
    return res.json(n);
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user!.id, read: false }, { read: true });
    res.status(204).end();
  })
);

export default router;
