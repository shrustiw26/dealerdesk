export interface LeadLike {
  customerName: string;
  model: string;
  stage: string;
  source?: string;
  budget?: number | null;
  nextFollowUp?: Date | string | null;
  activities?: { note: string; at?: Date | string }[];
}

export interface LeadInsight {
  summary: string;
  nextBestAction: string;
  priority: 'high' | 'medium' | 'low';
}

const DAY = 24 * 60 * 60 * 1000;

export function isFollowUpOverdue(lead: LeadLike, now = new Date()): boolean {
  if (!lead.nextFollowUp) return false;
  if (lead.stage === 'won' || lead.stage === 'lost') return false;
  return new Date(lead.nextFollowUp).getTime() < now.getTime();
}

/** Rule-based insight used when no LLM key is configured (and as a safe fallback). */
export function ruleBasedInsight(lead: LeadLike, now = new Date()): LeadInsight {
  const activityCount = lead.activities?.length ?? 0;
  const lastActivity = lead.activities?.[activityCount - 1];
  const daysSinceContact = lastActivity?.at
    ? Math.floor((now.getTime() - new Date(lastActivity.at).getTime()) / DAY)
    : null;
  const overdue = isFollowUpOverdue(lead, now);

  const summary =
    `${lead.customerName} is interested in the ${lead.model}` +
    (lead.budget ? ` with a budget of Rs ${lead.budget.toLocaleString('en-IN')}` : '') +
    `. Stage: ${lead.stage.replace('_', ' ')}, ${activityCount} logged interaction(s)` +
    (daysSinceContact !== null ? `, last contact ${daysSinceContact} day(s) ago.` : '.');

  let nextBestAction = 'Call the customer to understand requirements.';
  let priority: LeadInsight['priority'] = 'medium';

  switch (lead.stage) {
    case 'new':
      nextBestAction = 'Make first contact today and offer a test ride.';
      priority = 'high';
      break;
    case 'contacted':
      nextBestAction = 'Schedule a test ride for this week.';
      break;
    case 'test_ride':
      nextBestAction = 'Collect test-ride feedback and share on-road price and finance options.';
      priority = 'high';
      break;
    case 'negotiation':
      nextBestAction = 'Send a final quote with available offers and push for booking.';
      priority = 'high';
      break;
    case 'won':
      nextBestAction = 'Confirm delivery date and ask for a referral.';
      priority = 'low';
      break;
    case 'lost':
      nextBestAction = 'Add to a re-engagement list for future offers.';
      priority = 'low';
      break;
  }

  if (overdue) {
    nextBestAction = `Follow-up is overdue. ${nextBestAction}`;
    priority = 'high';
  }

  return { summary, nextBestAction, priority };
}
