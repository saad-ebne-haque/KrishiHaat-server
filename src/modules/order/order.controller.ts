
import { Request, Response, NextFunction } from "express";
import { OrderServices } from "./order.service.js";
import sendResponse from "../../utils/sendResponse.js";

const createOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      batchId,
      quantityKg,
      buyerPhone,
      deliveryDistrict,
      deliveryAddress,
    } = req.body;

    if (
      typeof batchId !== "string" ||
      !batchId.trim() ||
      typeof quantityKg !== "number" ||
      !Number.isInteger(quantityKg) ||
      quantityKg <= 0 ||
      typeof buyerPhone !== "string" ||
      !buyerPhone.trim() ||
      typeof deliveryDistrict !== "string" ||
      !deliveryDistrict.trim() ||
      typeof deliveryAddress !== "string" ||
      !deliveryAddress.trim()
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Valid batch ID and positive integer quantity are required",
      });
    }

    const result = await OrderServices.createOrder(
      res.locals.user.id,
      batchId,
      quantityKg,
      {
        buyerPhone,
        deliveryDistrict,
        deliveryAddress,
      }
    );

    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Order created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getBuyerOrders = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : "all";

    const result = await OrderServices.getBuyerOrders(
      res.locals.user.id,
      status
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Your orders retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleOrder = async (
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
        message: "Invalid order ID",
      });
    }

    const result = await OrderServices.getSingleOrder(
      id,
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Order retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Operator: Get buyers from operator's batches
const getOperatorBuyers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OrderServices.getOperatorBuyers(
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Operator buyers retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getBuyerDashboardStats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OrderServices.getBuyerDashboardStats(
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Buyer dashboard statistics retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getOperatorBatchOrders = async (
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
        message: "Invalid batch ID",
      });
    }

    const result = await OrderServices.getOperatorBatchOrders(
      res.locals.user.id,
      id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Batch orders retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const OrderControllers = {
  createOrder,
  getBuyerOrders,
  getSingleOrder,
  getOperatorBuyers,
  getBuyerDashboardStats,
  getOperatorBatchOrders,
};
