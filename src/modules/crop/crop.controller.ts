
import { Request, Response, NextFunction } from "express";
import { CropServices } from "./crop.service.js";
import sendResponse from "../../utils/sendResponse.js";

const createCrop = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { name, category, season, description, image } = req.body;

    if (
      !name?.trim() ||
      !category?.trim() ||
      !season?.trim() ||
      !description?.trim() ||
      !image?.trim()
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "All crop fields are required",
      });
    }

    const result = await CropServices.createCrop({
      name,
      category,
      season,
      description,
      image,
      createdBy: res.locals.user.id,
      isActive: true,
    });

    return sendResponse(res, {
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

    return sendResponse(res, {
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

    return sendResponse(res, {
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

    const { name, category, season, description, image, isActive } = req.body;

    if (
      name === undefined &&
      category === undefined &&
      season === undefined &&
      description === undefined &&
      image === undefined &&
      isActive === undefined
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "At least one field is required to update",
      });
    }

    const result = await CropServices.updateCrop(id, {
      name,
      category,
      season,
      description,
      image,
      isActive,
    });

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Crop updated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const deleteCrop = async (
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

    const result = await CropServices.deleteCrop(id);

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: result.message,
      data: result.crop,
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
  deleteCrop,
};
