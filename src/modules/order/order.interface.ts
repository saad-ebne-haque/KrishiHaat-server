
import { Types } from "mongoose";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "cancelled"
  | "failed";

export type PaymentStatus =
  | "unpaid"
  | "paid"
  | "failed"
  | "refund_pending"
  | "refunded";

export interface IOrder {
  buyerId: string;
  batchId: Types.ObjectId;
  batchTitle: string;
  cropName: string;
  image: string;
  harvestDate: Date;
  operatorEmail: string;
  farmName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  tranId: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
}

