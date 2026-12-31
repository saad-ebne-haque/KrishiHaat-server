
import { Request, Response, NextFunction } from "express";
import { UserServices } from "./user.service.js";
import sendResponse from "../../utils/sendResponse.js";

const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await UserServices.getAllUsers();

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

export const UserControllers = {
  getAllUsers,
};
