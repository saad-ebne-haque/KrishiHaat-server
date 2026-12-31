
import mongoose from "mongoose";

type BetterAuthUser = {
  _id: string;
  [key: string]: any;
};

const userCollection = () =>
  mongoose.connection.collection<BetterAuthUser>("user");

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
  role: "user" | "operator" | "admin"
) => {
  const result = await userCollection().findOneAndUpdate(
    { _id: userId },
    {
      $set: {
        role,
        isVerified: false,
      },
    },
    { returnDocument: "after" }
  );

  if (!result) {
    throw new Error("User not found");
  }

  return result;
};

const verifyOperator = async (
  userId: string,
  isVerified: boolean
) => {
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
};
