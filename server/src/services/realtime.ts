import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import type { AuthUser } from '../middleware/auth';

// Socket.IO pushes changes to open browsers so the board, dashboard and
// notification bell update without a page refresh.
// Rooms: `user:<id>` for each user, `managers` for every manager.
let io: Server | null = null;

export function initRealtime(server: HttpServer): void {
  io = new Server(server, { cors: { origin: config.clientUrl } });

  // Same JWT as the REST API, sent in the socket handshake.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) return next(new Error('Missing token'));
      socket.data.user = jwt.verify(token, config.jwtSecret) as AuthUser;
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as AuthUser;
    socket.join(`user:${user.id}`);
    if (user.role === 'manager') socket.join('managers');
  });

  console.log('[realtime] Socket.IO ready');
}

/** Tells the lead owner and all managers that lead data changed, so their screens refetch. */
export function broadcastLeadsChanged(assigneeId?: string | null): void {
  if (!io) return;
  const target = assigneeId ? io.to(`user:${assigneeId}`).to('managers') : io.to('managers');
  target.emit('leads:changed');
}

export function emitToUser(userId: string, event: string, payload?: unknown): void {
  io?.to(`user:${userId}`).emit(event, payload);
}
