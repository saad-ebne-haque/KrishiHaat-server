
import mongoose from "mongoose";
import Crop from "./crop.model.js";
import Batch from "../batch/batch.model.js";
import { ICrop } from "./crop.interface.js";

const createCrop = async (payload: ICrop) => {
  const name = payload.name?.trim();

  if (!name) {
    throw new Error("Crop name is required");
  }

  const existingCrop = await Crop.findOne({
    name: { $regex: `^${name}$`, $options: "i" },
  });

  if (existingCrop) {
    throw new Error("Crop already exists");
  }

  return Crop.create({
    ...payload,
    name,
    isActive: payload.isActive ?? true,
  });
};

// Public: Only active crops.
const getAllCrops = async () => {
  return Crop.find({ isActive: true }).sort({ name: 1 });
};

const getSingleCrop = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid crop ID");
  }

  const result = await Crop.findById(id);

  if (!result) {
    throw new Error("Crop not found");
  }

  return result;
};

const updateCrop = async (
  id: string,
  payload: Partial<ICrop>
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid crop ID");
  }

  if (payload.name !== undefined) {
    const name = payload.name.trim();

    if (!name) {
      throw new Error("Crop name cannot be empty");
    }

    const existingCrop = await Crop.findOne({
      _id: { $ne: id },
      name: { $regex: `^${name}$`, $options: "i" },
    });

    if (existingCrop) {
      throw new Error("Another crop with this name already exists");
    }

    payload.name = name;
  }

  const result = await Crop.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });

  if (!result) {
    throw new Error("Crop not found");
  }

  return result;
};

// Prevent deleting crops referenced by batches.
const deleteCrop = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid crop ID");
  }

  const crop = await Crop.findById(id);

  if (!crop) {
    throw new Error("Crop not found");
  }

  const usedByBatch = await Batch.exists({
    cropId: crop._id,
  });

  if (usedByBatch) {
    crop.isActive = false;
    await crop.save();

    return {
      message: "Crop is used by batches and has been deactivated instead",
      crop,
    };
  }

  await crop.deleteOne();

  return {
    message: "Crop deleted successfully",
    crop,
  };
};

export const CropServices = {
  createCrop,
  getAllCrops,
  getSingleCrop,
  updateCrop,
  deleteCrop,
};
