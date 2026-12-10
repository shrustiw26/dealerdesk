import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { api } from './api';
import { useAppDispatch, useAppSelector } from './store';

/**
 * Connects to the API's Socket.IO server while the user is logged in.
 * Server events don't carry data; they tell RTK Query which cached data is stale,
 * so the normal API calls refetch it (one source of truth, no duplicate logic).
 */
export function useRealtime(): void {
  const token = useAppSelector((s) => s.auth.token);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!token) return;
    const socket = io(import.meta.env.VITE_SOCKET_URL || '/', { auth: { token } });

    socket.on('leads:changed', () => {
      dispatch(api.util.invalidateTags([{ type: 'Lead', id: 'LIST' }, 'Dashboard', 'TestRide']));
    });
    socket.on('notification:new', () => {
      dispatch(api.util.invalidateTags(['Notification']));
    });

    return () => {
      socket.disconnect();
    };
  }, [token, dispatch]);
}
