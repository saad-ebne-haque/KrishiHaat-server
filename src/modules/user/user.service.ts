
import mongoose from "mongoose";
import { ObjectId, type Filter } from "mongodb";

type UserRole = "user" | "operator" | "admin";

type BetterAuthUser = {
  _id: string | ObjectId;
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

const getUserIdQuery = (userId: string): Filter<BetterAuthUser> => {
  validateUserId(userId);

  if (ObjectId.isValid(userId)) {
    return {
      $or: [{ _id: new ObjectId(userId) }, { _id: userId }],
    };
  }

  return { _id: userId };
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
    getUserIdQuery(userId),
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
  role: UserRole
) => {
  const availableRoles: UserRole[] = ["user", "operator", "admin"];

  if (!availableRoles.includes(role)) {
    throw new Error("Invalid user role");
  }

  const users = userCollection();
  const userIdQuery = getUserIdQuery(userId);
  const currentUser = await users.findOne(userIdQuery, {
    projection: {
      name: 1,
      email: 1,
      role: 1,
      isVerified: 1,
    },
  });

  if (!currentUser) {
    throw new Error("User not found");
  }

  const currentRole = currentUser.role || "user";

  if (currentRole === role) {
    return currentUser;
  }

  if (currentRole === "admin" && role !== "admin") {
    const adminCount = await users.countDocuments({ role: "admin" });

    if (adminCount <= 1) {
      throw new Error("Cannot demote the last administrator");
    }
  }

  const result = await users.findOneAndUpdate(
    {
      $and: [
        userIdQuery,
        currentUser.role
          ? { role: currentUser.role }
          : { role: { $exists: false } },
      ],
    },
    {
      $set: {
        role,
        isVerified: false,
      },
    },
    {
      returnDocument: "after",
      projection: {
        name: 1,
        email: 1,
        role: 1,
        isVerified: 1,
      },
    }
  );

  if (!result) {
    throw new Error("User role changed during this request");
  }

  return result;
};

const verifyOperator = async (
  userId: string,
  isVerified: boolean
) => {
  const userIdQuery = getUserIdQuery(userId);

  if (typeof isVerified !== "boolean") {
    throw new Error("Invalid verification status");
  }

  const result = await userCollection().findOneAndUpdate(
    {
      ...userIdQuery,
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
