import { buildNotifications, NotificationContext } from '../services/notifications';
import { escapeRegex } from '../routes/leads';

const ctx: NotificationContext = {
  lead: { id: 'lead1', customerName: 'Amit Patil', model: 'Pulsar N160', assignedTo: 'sales1' },
  managerIds: ['mgr1', 'mgr2'],
  actorName: 'Rahul',
};

describe('buildNotifications', () => {
  it('notifies the new owner when a lead is assigned', () => {
    const result = buildNotifications('lead.assigned', { leadId: 'lead1', assignedTo: 'sales2', by: 'mgr1' }, ctx);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ user: 'sales2', type: 'lead_assigned', link: '/leads/lead1' });
    expect(result[0].message).toContain('Amit Patil');
  });

  it('does not notify people about their own actions', () => {
    expect(buildNotifications('lead.assigned', { leadId: 'lead1', assignedTo: 'sales1', by: 'sales1' }, ctx)).toEqual([]);
  });

  it('notifies the lead owner when someone else books a test ride', () => {
    const result = buildNotifications('test_ride.scheduled', { leadId: 'lead1', at: '2026-12-15T10:30:00Z', by: 'mgr1' }, ctx);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ user: 'sales1', type: 'test_ride_scheduled' });
  });

  it('notifies every manager except the actor when a lead is won', () => {
    const result = buildNotifications('lead.stage_changed', { leadId: 'lead1', from: 'negotiation', to: 'won', by: 'mgr2' }, ctx);
    expect(result.map((n) => n.user)).toEqual(['mgr1']);
    expect(result[0].message).toBe('Amit Patil (Pulsar N160) marked Won by Rahul');
  });

  it('ignores stage changes that do not close the lead', () => {
    expect(buildNotifications('lead.stage_changed', { leadId: 'lead1', from: 'new', to: 'contacted' }, ctx)).toEqual([]);
  });

  it('ignores unknown topics', () => {
    expect(buildNotifications('something.else', { leadId: 'lead1' }, ctx)).toEqual([]);
  });
});

describe('escapeRegex', () => {
  it('escapes special characters so search text is matched literally', () => {
    const pattern = new RegExp(escapeRegex('a.b*(c)'), 'i');
    expect(pattern.test('A.B*(C)')).toBe(true);
    expect(pattern.test('axb')).toBe(false);
  });
});
