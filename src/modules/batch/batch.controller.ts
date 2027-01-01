
import { Request, Response, NextFunction } from "express";
import { BatchServices } from "./batch.service.js";
import sendResponse from "../../utils/sendResponse.js";

const createBatch = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      cropId,
      totalKg,
      pricePerKg,
      minOrderKg,
      harvestDate,
      location,
      description,
    } = req.body;

    if (
      !cropId ||
      totalKg === undefined ||
      pricePerKg === undefined ||
      minOrderKg === undefined ||
      !harvestDate ||
      !location ||
      !description
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "All batch fields are required",
      });
    }

    const result = await BatchServices.createBatch({
      ...req.body,
      operatorId: res.locals.user.id,
      availableKg: totalKg,
      soldKg: 0,
      status: "open",
    });

    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Batch created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllBatches = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await BatchServices.getAllBatches();

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Batches retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all batches regardless of status
const getAllBatchesForAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await BatchServices.getAllBatchesForAdmin();

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "All batches retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Public: Get only admin-approved batch details
const getSingleBatch = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid batch ID",
      });
    }

    const result = await BatchServices.getSingleBatch(id);

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Batch retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Operator: Get own batches including pending and rejected
const getOperatorBatches = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await BatchServices.getOperatorBatches(
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Your batches retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Operator: Get own batch details
const getOperatorBatchDetails = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid batch ID",
      });
    }

    const result = await BatchServices.getOperatorBatchDetails(
      id,
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Your batch details retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateBatch = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid batch ID",
      });
    }

    const result = await BatchServices.updateBatch(
      id,
      res.locals.user.id,
      req.body
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Batch updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateBatchStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;
    const { status } = req.body;

    if (
      typeof id !== "string" ||
      !["dispatched", "delivered", "cancelled"].includes(status)
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid batch ID or status",
      });
    }

    const result = await BatchServices.updateBatchStatus(
      id,
      res.locals.user.id,
      status
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Batch status updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteBatch = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid batch ID",
      });
    }

    const result = await BatchServices.deleteBatch(
      id,
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Batch deleted successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const BatchControllers = {
  createBatch,
  getAllBatches,
  getAllBatchesForAdmin,
  getSingleBatch,
  getOperatorBatches,
  getOperatorBatchDetails,
  updateBatch,
  updateBatchStatus,
  deleteBatch,
};
