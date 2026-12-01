import { Schema, model, Types } from 'mongoose';

const testRideSchema = new Schema(
  {
    lead: { type: Types.ObjectId, ref: 'Lead', required: true },
    model: { type: String, required: true },
    scheduledAt: { type: Date, required: true, index: true },
    status: { type: String, enum: ['scheduled', 'completed', 'no_show', 'cancelled'], default: 'scheduled' },
    feedback: { type: String },
    createdBy: { type: Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const TestRide = model('TestRide', testRideSchema);
