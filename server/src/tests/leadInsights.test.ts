import { isFollowUpOverdue, ruleBasedInsight } from '../utils/leadInsights';

const now = new Date('2026-12-01T10:00:00Z');

describe('isFollowUpOverdue', () => {
  it('is true when the follow-up date has passed for an open lead', () => {
    expect(isFollowUpOverdue({ customerName: 'A', model: 'X', stage: 'contacted', nextFollowUp: '2026-11-30T10:00:00Z' }, now)).toBe(true);
  });

  it('is false for closed leads even if the date has passed', () => {
    expect(isFollowUpOverdue({ customerName: 'A', model: 'X', stage: 'won', nextFollowUp: '2026-11-30T10:00:00Z' }, now)).toBe(false);
  });

  it('is false when no follow-up is set', () => {
    expect(isFollowUpOverdue({ customerName: 'A', model: 'X', stage: 'new' }, now)).toBe(false);
  });
});

describe('ruleBasedInsight', () => {
  it('marks new leads as high priority with a first-contact action', () => {
    const insight = ruleBasedInsight({ customerName: 'Amit', model: 'Pulsar N160', stage: 'new' }, now);
    expect(insight.priority).toBe('high');
    expect(insight.nextBestAction).toMatch(/first contact/i);
    expect(insight.summary).toContain('Amit');
  });

  it('flags overdue follow-ups and raises priority', () => {
    const insight = ruleBasedInsight(
      { customerName: 'Neha', model: 'Chetak EV', stage: 'contacted', nextFollowUp: '2026-11-29T10:00:00Z' },
      now
    );
    expect(insight.priority).toBe('high');
    expect(insight.nextBestAction).toMatch(/overdue/i);
  });

  it('includes days since last contact in the summary', () => {
    const insight = ruleBasedInsight(
      { customerName: 'Rohan', model: 'Dominar 400', stage: 'test_ride', activities: [{ note: 'Called', at: '2026-11-28T10:00:00Z' }] },
      now
    );
    expect(insight.summary).toMatch(/3 day\(s\) ago/);
  });
});
