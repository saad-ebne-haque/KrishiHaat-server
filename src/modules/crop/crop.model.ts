import { model, Schema } from "mongoose";
import { ICrop } from "./crop.interface.js";

const cropSchema = new Schema<ICrop>(
  {
    name: {
      type: String,
      required: [true, "Crop name is required"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Crop category is required"],
      trim: true,
    },
    season: {
      type: String,
      required: [true, "Crop season is required"],
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    image: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Crop = model<ICrop>("Crop", cropSchema);

export default Crop;