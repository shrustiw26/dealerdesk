import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User, ROLES } from '../models/User';
import { asyncHandler } from '../middleware/errors';
import { requireAuth, signToken } from '../middleware/auth';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(ROLES).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await User.create({ ...body, passwordHash });
    const authUser = { id: user.id, name: user.name, role: user.role };
    res.status(201).json({ token: signToken(authUser), user: authUser });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const authUser = { id: user.id, name: user.name, role: user.role };
    return res.json({ token: signToken(authUser), user: authUser });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.get(
  '/users',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const users = await User.find({}, 'name email role').sort({ name: 1 });
    res.json(users);
  })
);

export default router;
