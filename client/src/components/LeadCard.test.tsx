import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LeadCard, isOverdue } from './LeadCard';
import type { Lead } from '../types';

const baseLead: Lead = {
  _id: 'l1',
  customerName: 'Amit Patil',
  phone: '9800000001',
  model: 'Pulsar N160',
  source: 'walk_in',
  stage: 'contacted',
  budget: 135000,
  activities: [],
  updatedAt: new Date().toISOString(),
};

describe('LeadCard', () => {
  it('shows customer, model and budget', () => {
    render(
      <MemoryRouter>
        <LeadCard lead={baseLead} />
      </MemoryRouter>
    );
    expect(screen.getByText('Amit Patil')).toBeInTheDocument();
    expect(screen.getByText('Pulsar N160')).toBeInTheDocument();
    expect(screen.getByText(/1,35,000/)).toBeInTheDocument();
  });

  it('highlights an overdue follow-up', () => {
    const lead = { ...baseLead, nextFollowUp: new Date(Date.now() - 86_400_000).toISOString() };
    render(
      <MemoryRouter>
        <LeadCard lead={lead} />
      </MemoryRouter>
    );
    expect(screen.getByText('Follow-up overdue')).toBeInTheDocument();
    expect(screen.getByTestId('lead-card')).toHaveClass('overdue');
  });
});

describe('isOverdue', () => {
  it('ignores closed leads', () => {
    expect(isOverdue({ stage: 'won', nextFollowUp: '2020-01-01' })).toBe(false);
  });
});
