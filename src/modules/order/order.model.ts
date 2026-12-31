
import { model, Schema } from "mongoose";
import {
  IOrder,
  OrderStatus,
  PaymentStatus,
} from "./order.interface.js";

const orderSchema = new Schema<IOrder>(
  {
    buyerId: {
      type: String,
      required: true,
      index: true,
    },
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
      index: true,
    },
    quantityKg: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Order quantity must be an integer",
      },
    },
    pricePerKg: {
      type: Number,
      required: true,
      min: 1,
    },
    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    tranId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "dispatched",
        "delivered",
        "cancelled",
        "failed",
      ] satisfies OrderStatus[],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: [
        "unpaid",
        "paid",
        "failed",
        "refund_pending",
        "refunded",
      ] satisfies PaymentStatus[],
      default: "unpaid",
    },
  },
  {
    timestamps: true,
  }
);

const Order = model<IOrder>("Order", orderSchema);

export default Order;
