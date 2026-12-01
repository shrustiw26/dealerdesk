import { Schema, model, InferSchemaType, Types } from 'mongoose';

export const LEAD_STAGES = ['new', 'contacted', 'test_ride', 'negotiation', 'won', 'lost'] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

const activitySchema = new Schema(
  {
    note: { type: String, required: true },
    by: { type: Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const leadSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true },
    model: { type: String, required: true, trim: true },
    source: { type: String, enum: ['walk_in', 'website', 'phone', 'referral'], default: 'walk_in' },
    stage: { type: String, enum: LEAD_STAGES, default: 'new', index: true },
    assignedTo: { type: Types.ObjectId, ref: 'User', index: true },
    nextFollowUp: { type: Date, index: true },
    budget: { type: Number },
    activities: { type: [activitySchema], default: [] },
  },
  { timestamps: true }
);

leadSchema.index({ assignedTo: 1, stage: 1 });

export type LeadDoc = InferSchemaType<typeof leadSchema>;
export const Lead = model('Lead', leadSchema);
