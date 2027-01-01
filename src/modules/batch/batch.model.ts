
import { model, Schema } from "mongoose";
import { IBatch } from "./batch.interface.js";

const batchSchema = new Schema<IBatch>(
  {
    cropId: {
      type: Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
    },
    operatorId: {
      type: String,
      required: true,
      index: true,
    },
    totalKg: {
      type: Number,
      required: true,
      min: 1,
    },
    availableKg: {
      type: Number,
      required: true,
      min: 0,
    },
    soldKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    pricePerKg: {
      type: Number,
      required: true,
      min: 1,
    },
    minOrderKg: {
      type: Number,
      required: true,
      min: 1,
    },
    harvestDate: {
      type: Date,
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["open", "dispatched", "delivered", "cancelled"],
      default: "open",
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Batch = model<IBatch>("Batch", batchSchema);

export default Batch;
