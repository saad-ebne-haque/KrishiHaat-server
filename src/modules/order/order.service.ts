
import mongoose from "mongoose";
import Batch from "../batch/batch.model.js";
import Order from "./order.model.js";
import { IOrder } from "./order.interface.js";

const DELIVERY_CHARGE = 60;

const createOrder = async (
  buyerId: string,
  batchId: string,
  quantityKg: number
) => {
  if (!mongoose.Types.ObjectId.isValid(batchId)) {
    throw new Error("Invalid batch ID");
  }

  if (!Number.isInteger(quantityKg) || quantityKg <= 0) {
    throw new Error("Quantity must be a positive integer");
  }

  const batch = await Batch.findById(batchId);

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.status !== "open") {
    throw new Error("This batch is not available for ordering");
  }

  if (new Date(batch.harvestDate) <= new Date()) {
    throw new Error("Harvest date has already passed");
  }

  if (quantityKg < batch.minOrderKg) {
    throw new Error(
      `Minimum order quantity is ${batch.minOrderKg} KG`
    );
  }

  if (quantityKg > batch.availableKg) {
    throw new Error("Requested quantity is not available");
  }

  const totalAmount =
    quantityKg * batch.pricePerKg + DELIVERY_CHARGE;

  const tranId = `KH-${new mongoose.Types.ObjectId().toString()}`;

  const orderPayload: IOrder = {
    buyerId,
    batchId: batch._id,
    quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: DELIVERY_CHARGE,
    totalAmount,
    tranId,
    orderStatus: "pending",
    paymentStatus: "unpaid",
  };

  return Order.create(orderPayload);
};

const getBuyerOrders = async (buyerId: string) => {
  return Order.find({ buyerId })
    .populate({
      path: "batchId",
      populate: {
        path: "cropId",
      },
    })
    .sort({ createdAt: -1 });
};

const getSingleOrder = async (
  orderId: string,
  buyerId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  const result = await Order.findOne({
    _id: orderId,
    buyerId,
  }).populate({
    path: "batchId",
    populate: {
      path: "cropId",
    },
  });

  if (!result) {
    throw new Error("Order not found");
  }

  return result;
};

// Operator: Get buyers from operator's batches
const getOperatorBuyers = async (operatorId: string) => {
  const batches = await Batch.find({ operatorId }).select("_id");

  const batchIds = batches.map((batch) => batch._id);

  return Order.find({
    batchId: { $in: batchIds },
  })
    .populate({
      path: "batchId",
      populate: {
        path: "cropId",
      },
    })
    .sort({ createdAt: -1 });
};

export const OrderServices = {
  createOrder,
  getBuyerOrders,
  getSingleOrder,
  getOperatorBuyers,
};
