import { Request, Response, NextFunction } from "express";
import { CropServices } from "./crop.service.js";
import sendResponse from "../../utils/sendResponse.js";

const createCrop = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, category, description, image } = req.body;

    if (!name || !category || !description || !image) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "All crop fields are required",
      });
    }

    const result = await CropServices.createCrop({
      name,
      category,
      description,
      image,
      createdBy: res.locals.user.id,
      isActive: true,
    });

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

    const { name, category, description, image, isActive } = req.body;

    const result = await CropServices.updateCrop(id, {
      name,
      category,
      description,
      image,
      isActive,
    });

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