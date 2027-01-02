import mongoose from "mongoose";
import NotificationModel from "./notification.model.js";
import {
  CreateNotificationInput,
  NotificationSession,
} from "./notification.interface.js";

const createNotifications = async (
  notifications: CreateNotificationInput[],
  session?: NotificationSession
) => {
  if (notifications.length === 0) return [];

  return NotificationModel.insertMany(
    notifications.map((notification) => ({
      ...notification,
      readAt: null,
    })),
    { session }
  );
};

const getMyNotifications = async (
  recipientId: string,
  limit = 10
) => {
  const [notifications, unreadCount] = await Promise.all([
    NotificationModel.find({ recipientId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
    NotificationModel.countDocuments({
      recipientId,
      readAt: null,
    }),
  ]);

  return { notifications, unreadCount };
};

const markAsRead = async (
  notificationId: string,
  recipientId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw new Error("Invalid notification ID");
  }

  const notification = await NotificationModel.findOneAndUpdate(
    {
      _id: notificationId,
      recipientId,
      readAt: null,
    },
    { $set: { readAt: new Date() } },
    { returnDocument: "after" }
  );

  if (notification) return notification;

  const existingNotification = await NotificationModel.findOne({
    _id: notificationId,
    recipientId,
  });

  if (!existingNotification) {
    throw new Error("Notification not found");
  }

  return existingNotification;
};

const markAllAsRead = async (recipientId: string) => {
  const result = await NotificationModel.updateMany(
    { recipientId, readAt: null },
    { $set: { readAt: new Date() } }
  );

  return { modifiedCount: result.modifiedCount };
};

export const NotificationServices = {
  createNotifications,
  getMyNotifications,
  markAsRead,
  markAllAsRead,
};
