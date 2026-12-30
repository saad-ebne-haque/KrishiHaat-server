import { Types } from "mongoose";

export interface ICrop {
  name: string;
  category: string;
  description: string;
  image: string;
  isActive: boolean;
  createdBy: Types.ObjectId;
}