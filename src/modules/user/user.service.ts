
import mongoose from "mongoose";

const getAllUsers = async () => {
  const userCollection = mongoose.connection.collection("user");

  const users = await userCollection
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

  return users;
};

export const UserServices = {
  getAllUsers,
};
