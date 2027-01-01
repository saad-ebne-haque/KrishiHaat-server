
import { Types } from "mongoose";

export type PaymentStatus =
  | "PENDING"
  | "VALID"
  | "FAILED"
  | "CANCELLED";

export interface IPayment {
  orderId: Types.ObjectId;
  batchId: Types.ObjectId;
  buyerId: string;
  tranId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  valId?: string;
  bankTranId?: string;
  cardType?: string;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
  paymentGatewayData?: Record<string, unknown>;
}
