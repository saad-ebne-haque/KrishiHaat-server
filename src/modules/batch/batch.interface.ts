
import { Types } from "mongoose";

export type BatchStatus =
  | "open"
  | "dispatched"
  | "delivered"
  | "cancelled";

export type BatchApprovalStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface IBatch {
  cropId: Types.ObjectId;
  cropName: string;
  category: string;
  title: string;
  image: string;
  district: string;
  operatorId: string;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  totalKg: number;
  availableKg: number;
  soldKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  harvestDate: Date;
  location: string;
  description: string;
  status: BatchStatus;
  approvalStatus: BatchApprovalStatus;
}
