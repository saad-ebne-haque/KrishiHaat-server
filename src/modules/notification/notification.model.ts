import { model, Schema } from "mongoose";
import {
  INotification,
  NotificationRole,
  NotificationType,
} from "./notification.interface.js";

const notificationRoles: NotificationRole[] = [
  "user",
  "operator",
  "admin",
];

const notificationTypes: NotificationType[] = [
  "order_placed",
  "order_paid",
  "payment_success",
  "payment_failed",
  "payment_cancelled",
  "refund_pending",
  "order_dispatched",
  "order_delivered",
  "order_cancelled",
  "batch_submitted",
  "batch_approved",
  "batch_rejected",
  "operator_verified",
];

const notificationSchema = new Schema<INotification>(
  {
    recipientId: { type: String, required: true, index: true },
    recipientRole: {
      type: String,
      enum: notificationRoles,
      required: true,
    },
    type: {
      type: String,
      enum: notificationTypes,
      required: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    href: {
      type: String,
      required: true,
      validate: {
        validator: (value: string) =>
          value.startsWith("/") && !value.startsWith("//"),
        message: "Notification links must be relative app paths",
      },
    },
    entityId: { type: String, required: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, readAt: 1 });

const NotificationModel = model<INotification>(
  "Notification",
  notificationSchema
);

export default NotificationModel;
