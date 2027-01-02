import { ClientSession, Types } from "mongoose";

export type NotificationRole = "user" | "operator" | "admin";

export type NotificationType =
  | "order_placed"
  | "order_paid"
  | "payment_success"
  | "payment_failed"
  | "payment_cancelled"
  | "refund_pending"
  | "order_dispatched"
  | "order_delivered"
  | "order_cancelled"
  | "batch_submitted"
  | "batch_approved"
  | "batch_rejected"
  | "operator_verified";

export interface INotification {
  recipientId: string;
  recipientRole: NotificationRole;
  type: NotificationType;
  title: string;
  message: string;
  href: string;
  entityId: string;
  readAt: Date | null;
}

export interface CreateNotificationInput
  extends Omit<INotification, "readAt"> {}

export type NotificationSession = ClientSession;

export interface NotificationDocument extends INotification {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
