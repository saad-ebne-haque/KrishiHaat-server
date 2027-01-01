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

const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await AdminServices.getAllUsers();

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Users retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const verifyOperator = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid operator ID",
      });
    }

    const result = await AdminServices.verifyOperator(id);

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Operator verified successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const AdminControllers = {
  getDashboardStats,
  getAllUsers,
  verifyOperator,
};