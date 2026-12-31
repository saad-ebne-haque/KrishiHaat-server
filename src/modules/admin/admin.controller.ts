import { Request, Response, NextFunction } from "express";
import { AdminServices } from "./admin.service.js";
import sendResponse from "../../utils/sendResponse.js";

const getDashboardStats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await AdminServices.getDashboardStats();

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Dashboard statistics retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const AdminControllers = {
  getDashboardStats,
};
