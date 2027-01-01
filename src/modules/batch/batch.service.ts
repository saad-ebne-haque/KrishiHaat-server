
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

  return Batch.create({
    ...payload,
    availableKg: payload.totalKg,
    soldKg: 0,
    status: "open",
    approvalStatus: "pending",
  });
};

// Public: Only approved and available batches
const getAllBatches = async () => {
  return Batch.find({
    status: "open",
    approvalStatus: "approved",
    availableKg: { $gt: 0 },
  })
    .populate("cropId")
    .sort({ createdAt: -1 });
};

// Admin: Get all batches
const getAllBatchesForAdmin = async () => {
  return Batch.find()
    .populate("cropId")
    .sort({ createdAt: -1 });
};

// Public: Only admin-approved batches
const getSingleBatch = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const result = await Batch.findOne({
    _id: id,
    approvalStatus: "approved",
  }).populate("cropId");

  if (!result) {
    throw new Error("Batch not found or not available");
  }

  return result;
};

// Operator: Get own batches
const getOperatorBatches = async (operatorId: string) => {
  return Batch.find({ operatorId })
    .populate("cropId")
    .sort({ createdAt: -1 });
};

// Operator: Get own batch details, including pending/rejected
const getOperatorBatchDetails = async (
  id: string,
  operatorId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const result = await Batch.findOne({
    _id: id,
    operatorId,
  }).populate("cropId");

  if (!result) {
    throw new Error("Batch not found");
  }

  return result;
};

const updateBatch = async (
  id: string,
  operatorId: string,
  payload: Partial<IBatch>
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findOne({ _id: id, operatorId });

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.status !== "open") {
    throw new Error("Only open batches can be updated");
  }

  const totalKg = payload.totalKg ?? batch.totalKg;
  const pricePerKg = payload.pricePerKg ?? batch.pricePerKg;
  const minOrderKg = payload.minOrderKg ?? batch.minOrderKg;

  if (
    totalKg <= 0 ||
    totalKg < batch.soldKg ||
    pricePerKg <= 0 ||
    minOrderKg <= 0 ||
    minOrderKg > totalKg
  ) {
    throw new Error("Invalid batch information");
  }

  if (
    payload.harvestDate &&
    new Date(payload.harvestDate) <= new Date()
  ) {
    throw new Error("Harvest date must be in the future");
  }

  if (payload.cropId) {
    const crop = await Crop.findById(payload.cropId);

    if (!crop || !crop.isActive) {
      throw new Error("Crop not found or inactive");
    }
  }

  if (payload.totalKg !== undefined) {
    batch.totalKg = totalKg;
    batch.availableKg = totalKg - batch.soldKg;
  }

  if (payload.cropId !== undefined) batch.cropId = payload.cropId;
  if (payload.pricePerKg !== undefined) batch.pricePerKg = pricePerKg;
  if (payload.minOrderKg !== undefined) batch.minOrderKg = minOrderKg;

  if (payload.harvestDate !== undefined) {
    batch.harvestDate = payload.harvestDate;
  }

  if (payload.location !== undefined) batch.location = payload.location;

  if (payload.description !== undefined) {
    batch.description = payload.description;
  }

  // Every operator edit requires fresh admin approval.
  batch.approvalStatus = "pending";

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

  if (batch.approvalStatus !== "approved") {
    throw new Error("Batch must be approved by admin first");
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

  if (batch.status !== "open") {
    throw new Error("Only open batches can be deleted");
  }

  const existingOrders = await Order.exists({
    batchId: batch._id,
    orderStatus: {
      $in: ["confirmed", "dispatched", "delivered"],
    },
  });

  if (existingOrders) {
    throw new Error("Cannot delete a batch with confirmed orders");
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
  getOperatorBatchDetails,
  updateBatch,
  updateBatchStatus,
  deleteBatch,
};
