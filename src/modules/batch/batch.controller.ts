
import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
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
      title,
      image,
      district,
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge,
      harvestDate,
      location,
      description,
    } = req.body;

    if (
      typeof cropId !== "string" ||
      !mongoose.Types.ObjectId.isValid(cropId) ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof district !== "string" ||
      !district.trim() ||
      typeof totalKg !== "number" ||
      !Number.isFinite(totalKg) ||
      totalKg <= 0 ||
      !Number.isInteger(totalKg) ||
      typeof pricePerKg !== "number" ||
      !Number.isFinite(pricePerKg) ||
      pricePerKg <= 0 ||
      typeof minOrderKg !== "number" ||
      !Number.isFinite(minOrderKg) ||
      minOrderKg <= 0 ||
      !Number.isInteger(minOrderKg) ||
      minOrderKg > totalKg ||
      (deliveryCharge !== undefined &&
        (typeof deliveryCharge !== "number" ||
          !Number.isFinite(deliveryCharge) ||
          deliveryCharge < 0)) ||
      typeof harvestDate !== "string" ||
      !harvestDate.trim() ||
      typeof location !== "string" ||
      !location.trim() ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Valid batch information is required",
      });
    }

    const parsedHarvestDate = new Date(harvestDate);

    if (Number.isNaN(parsedHarvestDate.getTime())) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid harvest date",
      });
    }

    const result = await BatchServices.createBatch({
      cropId: new mongoose.Types.ObjectId(cropId),
      cropName: "",
      category: "",
      title: title.trim(),
      image: typeof image === "string" ? image.trim() : "",
      district: district.trim(),
      operatorName: "",
      operatorEmail: "",
      farmName: "",
      totalKg,
      pricePerKg,
      minOrderKg,
      deliveryCharge:
        typeof deliveryCharge === "number" ? deliveryCharge : 60,
      harvestDate: parsedHarvestDate,
      location: location.trim(),
      description: description.trim(),
      operatorId: res.locals.user.id,
      availableKg: totalKg,
      soldKg: 0,
      status: "open",
      approvalStatus: "pending",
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

// Public: Get approved batches
const getAllBatches = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search
        : undefined;
    const category =
      typeof req.query.category === "string"
        ? req.query.category
        : undefined;
    const district =
      typeof req.query.district === "string"
        ? req.query.district
        : undefined;
    const sort =
      typeof req.query.sort === "string"
        ? req.query.sort
        : undefined;
    const page =
      typeof req.query.page === "string"
        ? Number.parseInt(req.query.page, 10)
        : undefined;
    const limit =
      typeof req.query.limit === "string"
        ? Number.parseInt(req.query.limit, 10)
        : undefined;

    const result = await BatchServices.getAllBatches({
      search,
      category,
      district,
      sort,
      page,
      limit,
    });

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

    if (typeof id !== "string" || !id.trim()) {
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

    if (typeof id !== "string" || !id.trim()) {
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

    if (typeof id !== "string" || !id.trim()) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid batch ID",
      });
    }

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Object.keys(req.body).length === 0
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "At least one field is required to update batch",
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
      !id.trim() ||
      typeof status !== "string" ||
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
      status as "dispatched" | "delivered" | "cancelled"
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

    if (typeof id !== "string" || !id.trim()) {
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

const getOperatorDashboardStats = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await BatchServices.getOperatorDashboardStats(
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Operator dashboard statistics retrieved successfully",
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
  getOperatorDashboardStats,
};
