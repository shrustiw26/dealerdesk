import { Schema, model, Types } from 'mongoose';

export const NOTIFICATION_TYPES = ['lead_assigned', 'test_ride_scheduled', 'lead_closed'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

const notificationSchema = new Schema(
  {
    user: { type: Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    message: { type: String, required: true },
    link: { type: String },
    read: { type: Boolean, default: false },
    // Identifies the event that produced this notification. Together with `user` it is
    // unique, so a Kafka message delivered twice never creates a duplicate notification.
    eventKey: { type: String, required: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, eventKey: 1 }, { unique: true });
notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export const Notification = model('Notification', notificationSchema);
