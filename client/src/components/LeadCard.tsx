import { Link } from 'react-router-dom';
import type { Lead } from '../types';

export function isOverdue(lead: Pick<Lead, 'nextFollowUp' | 'stage'>, now = new Date()): boolean {
  if (!lead.nextFollowUp || lead.stage === 'won' || lead.stage === 'lost') return false;
  return new Date(lead.nextFollowUp).getTime() < now.getTime();
}

interface Props {
  lead: Lead;
  onDragStart?: (id: string) => void;
}

export function LeadCard({ lead, onDragStart }: Props) {
  const overdue = isOverdue(lead);
  const owner = typeof lead.assignedTo === 'object' ? lead.assignedTo?.name : undefined;

  return (
    <div
      className={`lead-card${overdue ? ' overdue' : ''}`}
      draggable={Boolean(onDragStart)}
      onDragStart={() => onDragStart?.(lead._id)}
      data-testid="lead-card"
    >
      <Link to={`/leads/${lead._id}`} className="lead-name">
        {lead.customerName}
      </Link>
      <div className="lead-model">{lead.model}</div>
      {lead.budget ? <div className="muted">Budget: ₹{lead.budget.toLocaleString('en-IN')}</div> : null}
      {owner && <div className="muted">Owner: {owner}</div>}
      {lead.nextFollowUp && (
        <div className={overdue ? 'badge badge-red' : 'badge'}>
          {overdue ? 'Follow-up overdue' : `Follow-up ${new Date(lead.nextFollowUp).toLocaleDateString('en-IN')}`}
        </div>
      )}
    </div>
  );
}
