import { timeAgo } from './NotificationBell';

describe('timeAgo', () => {
  const now = new Date('2026-12-10T12:00:00Z').getTime();

  it('shows "just now" for under a minute', () => {
    expect(timeAgo('2026-12-10T11:59:40Z', now)).toBe('just now');
  });

  it('shows minutes, hours and days', () => {
    expect(timeAgo('2026-12-10T11:45:00Z', now)).toBe('15m ago');
    expect(timeAgo('2026-12-10T09:00:00Z', now)).toBe('3h ago');
    expect(timeAgo('2026-12-08T12:00:00Z', now)).toBe('2d ago');
  });
});
