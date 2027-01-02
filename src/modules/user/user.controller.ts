
import { Request, Response, NextFunction } from "express";
import { ObjectId } from "mongodb";
import { UserServices } from "./user.service.js";
import sendResponse from "../../utils/sendResponse.js";

type UserRole = "user" | "operator" | "admin";

const isUserRole = (value: unknown): value is UserRole =>
  value === "user" || value === "operator" || value === "admin";

const isSameUserId = (first: string, second: string) => {
  if (ObjectId.isValid(first) && ObjectId.isValid(second)) {
    return new ObjectId(first).equals(new ObjectId(second));
  }

  return first === second;
};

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

const updateUserRole = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;
    const role = req.body?.role;

    if (
      typeof id !== "string" ||
      !id.trim() ||
      id.length > 128 ||
      !isUserRole(role)
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid user ID or role",
      });
    }

    if (isSameUserId(id, res.locals.user.id)) {
      return sendResponse(res, {
        statusCode: 403,
        success: false,
        message: "You cannot change your own role",
      });
    }

    const result = await UserServices.updateUserRole(
      id,
      role
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "User role updated successfully",
      data: result,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "Cannot demote the last administrator"
    ) {
      return sendResponse(res, {
        statusCode: 409,
        success: false,
        message: error.message,
      });
    }

    if (
      error instanceof Error &&
      error.message === "User role changed during this request"
    ) {
      return sendResponse(res, {
        statusCode: 409,
        success: false,
        message: "This user's role changed. Refresh and try again.",
      });
    }

    if (error instanceof Error && error.message === "User not found") {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};

const verifyOperator = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;
    const { isVerified } = req.body;

    if (
      typeof id !== "string" ||
      typeof isVerified !== "boolean"
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Valid user ID and verification status are required",
      });
    }

    const result = await UserServices.verifyOperator(
      id,
      isVerified
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: isVerified
        ? "Operator verified successfully"
        : "Operator verification revoked",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await UserServices.updateProfile(
      res.locals.user.id,
      req.body
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Profile updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const UserControllers = {
  getAllUsers,
  updateUserRole,
  verifyOperator,
  updateProfile,
};
