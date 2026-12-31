
import mongoose from "mongoose";

const userCollection = () =>
  mongoose.connection.collection("user");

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
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  if (!["user", "operator", "admin"].includes(role)) {
    throw new Error("Invalid user role");
  }

  const result = await userCollection().findOneAndUpdate(
    { _id: new mongoose.Types.ObjectId(userId) },
    {
      $set: {
        role,
        isVerified: role === "operator" ? false : false,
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
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const result = await userCollection().findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(userId),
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
