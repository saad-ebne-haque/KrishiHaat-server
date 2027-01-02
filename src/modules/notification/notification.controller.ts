import { NextFunction, Request, Response } from "express";
import { NotificationServices } from "./notification.service.js";
import sendResponse from "../../utils/sendResponse.js";

const getMyNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const requestedLimit =
      typeof req.query.limit === "string"
        ? Number.parseInt(req.query.limit, 10)
        : 10;
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(50, Math.max(1, requestedLimit))
      : 10;

    const result = await NotificationServices.getMyNotifications(
      res.locals.user.id,
      limit
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Notifications retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid notification ID",
      });
    }

    const result = await NotificationServices.markAsRead(
      id,
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Notification marked as read",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const markAllAsRead = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await NotificationServices.markAllAsRead(
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "All notifications marked as read",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const NotificationControllers = {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
};
