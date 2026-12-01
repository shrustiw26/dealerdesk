import { Request, Response, NextFunction, RequestHandler } from 'express';
import { ZodError } from 'zod';

/** Wraps async route handlers so rejected promises reach the error handler. */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: 'Validation failed', issues: err.issues });
  }
  const e = err as { name?: string; message?: string; code?: number };
  if (e.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (e.code === 11000) return res.status(409).json({ message: 'Already exists' });
  console.error(err);
  return res.status(500).json({ message: 'Something went wrong' });
}
