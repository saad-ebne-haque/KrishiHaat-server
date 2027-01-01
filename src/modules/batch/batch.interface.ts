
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
  operatorId: string;
  totalKg: number;
  availableKg: number;
  soldKg: number;
  pricePerKg: number;
  minOrderKg: number;
  harvestDate: Date;
  location: string;
  description: string;
  status: BatchStatus;
  approvalStatus: BatchApprovalStatus;
}
