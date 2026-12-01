import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useLoginMutation } from '../app/api';
import { useAppDispatch, useAppSelector } from '../app/store';
import { loggedIn } from '../features/authSlice';

export function Login() {
  const [email, setEmail] = useState('manager@dealerdesk.dev');
  const [password, setPassword] = useState('demo123');
  const [login, { isLoading, error }] = useLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const result = await login({ email, password }).unwrap();
    dispatch(loggedIn(result));
    navigate('/');
  };

  return (
    <div className="login-page">
      <form className="card form" onSubmit={submit}>
        <h2>DealerDesk</h2>
        <p className="muted">Lead &amp; test-ride management for dealership sales teams</p>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
        {error && <p className="error">Invalid email or password</p>}
        <button type="submit" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Sign in'}</button>
        <p className="muted small">Demo: manager@dealerdesk.dev or rahul@dealerdesk.dev / demo123</p>
      </form>
    </div>
  );
}
