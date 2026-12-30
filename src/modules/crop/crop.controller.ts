
import { Request, Response, NextFunction } from "express";
import { CropServices } from "./crop.service.js";
import sendResponse from "../../utils/sendResponse.js";

const createCrop = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await CropServices.createCrop(req.body);

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Crop created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAllCrops = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await CropServices.getAllCrops();

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Crops retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getSingleCrop = async (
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
        message: "Invalid crop ID",
      });
    }

    const result = await CropServices.getSingleCrop(id);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Crop retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const updateCrop = async (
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
        message: "Invalid crop ID",
      });
    }

    const result = await CropServices.updateCrop(id, req.body);

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Crop updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const CropControllers = {
  createCrop,
  getAllCrops,
  getSingleCrop,
  updateCrop,
};
