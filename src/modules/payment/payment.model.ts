
import { model, Schema } from "mongoose";
import {
  IPayment,
  PaymentStatus,
} from "./payment.interface.js";

const paymentSchema = new Schema<IPayment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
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
    tranId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "BDT",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "PENDING",
        "VALID",
        "FAILED",
        "CANCELLED",
      ] satisfies PaymentStatus[],
      default: "PENDING",
    },
    valId: String,
    bankTranId: String,
    cardType: String,
    buyerEmail: {
      type: String,
      required: true,
      trim: true,
    },
    operatorEmail: {
      type: String,
      required: true,
      trim: true,
      default: "",
    },
    cropName: {
      type: String,
      required: true,
      trim: true,
      default: "",
    },
    paymentGatewayData: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

const Payment = model<IPayment>("Payment", paymentSchema);

export default Payment;
