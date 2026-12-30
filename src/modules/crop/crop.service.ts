import Crop from "./crop.model.js";
import { ICrop } from "./crop.interface.js";

const createCrop = async (payload: ICrop) => {
  const result = await Crop.create(payload);
  return result;
};

const getAllCrops = async () => {
  const result = await Crop.find();
  return result;
};

const getSingleCrop = async (id: string) => {
  const result = await Crop.findById(id);

  if (!result) {
    throw new Error("Crop not found");
  }

  return result;
};

const updateCrop = async (id: string, payload: Partial<ICrop>) => {
  const result = await Crop.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });

  if (!result) {
    throw new Error("Crop not found");
  }

  return result;
};

export const CropServices = {
  createCrop,
  getAllCrops,
  getSingleCrop,
  updateCrop,
};