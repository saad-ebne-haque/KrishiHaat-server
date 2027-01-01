
import mongoose from "mongoose";

type UserRole = "user" | "operator" | "admin";

type BetterAuthUser = {
  _id: string;
  name?: string;
  email?: string;
  role?: UserRole;
  isVerified?: boolean;
  [key: string]: any;
};

const userCollection = () =>
  mongoose.connection.collection<BetterAuthUser>("user");

const validateUserId = (userId: string) => {
  if (
    typeof userId !== "string" ||
    !userId.trim() ||
    userId.length > 128
  ) {
    throw new Error("Invalid user ID");
  }
};

const updateProfile = async (
  userId: string,
  payload: {
    name?: string;
    image?: string;
    phone?: string;
    district?: string;
    address?: string;
    farmName?: string;
  }
) => {
  validateUserId(userId);

  const update: Record<string, string> = {};

  if (payload.name !== undefined) {
    const name = payload.name.trim();
    if (name.length < 2) {
      throw new Error("Name must be at least 2 characters");
    }
    update.name = name;
  }

  if (payload.image !== undefined) update.image = payload.image.trim();
  if (payload.phone !== undefined) update.phone = payload.phone.trim();
  if (payload.district !== undefined) update.district = payload.district.trim();
  if (payload.address !== undefined) update.address = payload.address.trim();
  if (payload.farmName !== undefined) update.farmName = payload.farmName.trim();

  if (Object.keys(update).length === 0) {
    throw new Error("At least one profile field is required");
  }

  const result = await userCollection().findOneAndUpdate(
    { _id: userId },
    { $set: update },
    { returnDocument: "after" }
  );

  if (!result) {
    throw new Error("User not found");
  }

  return result;
};

const getAllUsers = async () => {
  return userCollection()
    .find(
      {},
      {
        projection: {
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          isVerified: 1,
          phone: 1,
          district: 1,
          address: 1,
          farmName: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      }
    )
    .sort({ createdAt: -1 })
    .toArray();
};

const updateUserRole = async (
  userId: string,
  role: "user" | "operator"
) => {
  validateUserId(userId);

  if (!["user", "operator"].includes(role)) {
    throw new Error("Invalid user role");
  }

  const result = await userCollection().findOneAndUpdate(
    {
      _id: userId,
      role: { $ne: "admin" },
    },
    {
      $set: {
        role,
        isVerified: false,
      },
    },
    { returnDocument: "after" }
  );

  if (!result) {
    throw new Error("User not found or admin role cannot be changed");
  }

  return result;
};

const verifyOperator = async (
  userId: string,
  isVerified: boolean
) => {
  validateUserId(userId);

  if (typeof isVerified !== "boolean") {
    throw new Error("Invalid verification status");
  }

  const result = await userCollection().findOneAndUpdate(
    {
      _id: userId,
      role: "operator",
    },
    {
      $set: { isVerified },
    },
    { returnDocument: "after" }
  );

  if (!result) {
    throw new Error("Operator not found");
  }

  return result;
};

export const UserServices = {
  getAllUsers,
  updateUserRole,
  verifyOperator,
  updateProfile,
};
