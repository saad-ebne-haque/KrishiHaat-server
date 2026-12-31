
import mongoose from "mongoose";
import Batch from "./batch.model.js";
import Crop from "../crop/crop.model.js";
import { IBatch } from "./batch.interface.js";
import Order from "../order/order.model.js";

const createBatch = async (payload: IBatch) => {
  const crop = await Crop.findById(payload.cropId);

  if (!crop || !crop.isActive) {
    throw new Error("Crop not found or inactive");
  }

  if (new Date(payload.harvestDate) <= new Date()) {
    throw new Error("Harvest date must be in the future");
  }

  if (
    payload.totalKg <= 0 ||
    payload.pricePerKg <= 0 ||
    payload.minOrderKg <= 0 ||
    payload.minOrderKg > payload.totalKg
  ) {
    throw new Error("Invalid batch information");
  }

  const result = await Batch.create({
    ...payload,
    availableKg: payload.totalKg,
    soldKg: 0,
    status: "open",
  });

  return result;
};

// Public: Get available open batches
const getAllBatches = async () => {
  return Batch.find({
    status: "open",
    availableKg: { $gt: 0 },
  })
    .populate("cropId")
    .sort({ createdAt: -1 });
};

// Admin: Get all batches regardless of status
const getAllBatchesForAdmin = async () => {
  return Batch.find()
    .populate("cropId")
    .sort({ createdAt: -1 });
};

const getSingleBatch = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const result = await Batch.findById(id).populate("cropId");

  if (!result) {
    throw new Error("Batch not found");
  }

  return result;
};

const getOperatorBatches = async (operatorId: string) => {
  return Batch.find({ operatorId })
    .populate("cropId")
    .sort({ createdAt: -1 });
};

const updateBatch = async (
  id: string,
  operatorId: string,
  payload: Partial<IBatch>
) => {
  const batch = await Batch.findOne({ _id: id, operatorId });

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.status !== "open") {
    throw new Error("Only open batches can be updated");
  }

  if (
    payload.totalKg !== undefined &&
    payload.totalKg < batch.soldKg
  ) {
    throw new Error("Total quantity cannot be less than sold quantity");
  }

  if (payload.harvestDate && new Date(payload.harvestDate) <= new Date()) {
    throw new Error("Harvest date must be in the future");
  }

  const allowedUpdates = {
    cropId: payload.cropId,
    totalKg: payload.totalKg,
    pricePerKg: payload.pricePerKg,
    minOrderKg: payload.minOrderKg,
    harvestDate: payload.harvestDate,
    location: payload.location,
    description: payload.description,
  };

  Object.entries(allowedUpdates).forEach(([key, value]) => {
    if (value !== undefined) {
      (batch as any)[key] = value;
    }
  });

  if (payload.totalKg !== undefined) {
    batch.availableKg = payload.totalKg - batch.soldKg;
  }

  await batch.save();

  return batch;
};

const updateBatchStatus = async (
  id: string,
  operatorId: string,
  status: "dispatched" | "delivered" | "cancelled"
) => {
  const batch = await Batch.findOne({ _id: id, operatorId });

  if (!batch) {
    throw new Error("Batch not found");
  }

  const allowedTransitions: Record<string, string[]> = {
    open: ["dispatched", "cancelled"],
    dispatched: ["delivered"],
  };

  if (!allowedTransitions[batch.status]?.includes(status)) {
    throw new Error("Invalid batch status transition");
  }

  batch.status = status;
  await batch.save();

  // Update related orders automatically.
  if (status === "dispatched") {
    await Order.updateMany(
      {
        batchId: batch._id,
        orderStatus: "confirmed",
      },
      {
        orderStatus: "dispatched",
      }
    );
  }

  if (status === "delivered") {
    await Order.updateMany(
      {
        batchId: batch._id,
        orderStatus: "dispatched",
      },
      {
        orderStatus: "delivered",
      }
    );
  }

  if (status === "cancelled") {
    await Order.updateMany(
      {
        batchId: batch._id,
        orderStatus: "confirmed",
      },
      {
        orderStatus: "cancelled",
        paymentStatus: "refund_pending",
      }
    );
  }

  return batch;
};

const deleteBatch = async (id: string, operatorId: string) => {
  const batch = await Batch.findOne({ _id: id, operatorId });

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.soldKg > 0) {
    throw new Error("Cannot delete a batch with sold quantity");
  }

  if (batch.status !== "open") {
    throw new Error("Only open batches can be deleted");
  }

  await batch.deleteOne();

  return batch;
};

export const BatchServices = {
  createBatch,
  getAllBatches,
  getAllBatchesForAdmin,
  getSingleBatch,
  getOperatorBatches,
  updateBatch,
  updateBatchStatus,
  deleteBatch,
};
