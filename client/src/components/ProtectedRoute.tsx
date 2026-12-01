import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../app/store';
import type { Role } from '../types';

export function ProtectedRoute({ role }: { role?: Role }) {
  const user = useAppSelector((s) => s.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <Outlet />;
}
