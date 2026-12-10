import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/store';
import { loggedOut } from '../features/authSlice';
import { api } from '../app/api';
import { useRealtime } from '../app/useRealtime';
import { NotificationBell } from './NotificationBell';

export function Layout() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  useRealtime();

  const logout = () => {
    dispatch(loggedOut());
    dispatch(api.util.resetApiState());
    navigate('/login');
  };

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">DealerDesk</span>
        <nav>
          <NavLink to="/" end>Pipeline</NavLink>
          <NavLink to="/follow-ups">Follow-ups</NavLink>
          <NavLink to="/test-rides">Test Rides</NavLink>
          {user?.role === 'manager' && <NavLink to="/dashboard">Dashboard</NavLink>}
        </nav>
        <NotificationBell />
        <span className="user">
          {user?.name} ({user?.role})
          <button className="link-btn" onClick={logout}>Logout</button>
        </span>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
