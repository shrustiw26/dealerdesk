export type Role = 'salesperson' | 'manager';
export type LeadStage = 'new' | 'contacted' | 'test_ride' | 'negotiation' | 'won' | 'lost';

export const STAGES: { key: LeadStage; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'test_ride', label: 'Test Ride' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'won', label: 'Won' },
  { key: 'lost', label: 'Lost' },
];

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface Activity {
  note: string;
  at: string;
  by?: { _id: string; name: string } | string;
}

export interface Lead {
  _id: string;
  customerName: string;
  phone: string;
  email?: string;
  model: string;
  source: 'walk_in' | 'website' | 'phone' | 'referral';
  stage: LeadStage;
  assignedTo?: { _id: string; name: string } | string;
  nextFollowUp?: string;
  budget?: number;
  activities: Activity[];
  updatedAt: string;
}

export interface TestRide {
  _id: string;
  lead: { _id: string; customerName: string; phone: string } | string;
  model: string;
  scheduledAt: string;
  status: 'scheduled' | 'completed' | 'no_show' | 'cancelled';
  feedback?: string;
}

export interface LeadInsight {
  summary: string;
  nextBestAction: string;
  priority: 'high' | 'medium' | 'low';
  source: 'llm' | 'rules';
}

export interface DashboardStats {
  totalLeads: number;
  conversionRate: number;
  stageCounts: Partial<Record<LeadStage, number>>;
  bySalesperson: { name: string; total: number; won: number }[];
  ridesToday: number;
  overdueFollowUps: number;
}

export interface AppNotification {
  _id: string;
  type: 'lead_assigned' | 'test_ride_scheduled' | 'lead_closed';
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}
