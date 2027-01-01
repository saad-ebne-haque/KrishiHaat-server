import mongoose from "mongoose";

import Crop from "../crop/crop.model.js";
import Batch from "../batch/batch.model.js";
import Order from "../order/order.model.js";
import Payment from "../payment/payment.model.js";

const getDashboardStats = async () => {
  const userCollection = mongoose.connection.collection("user");

  const [
    totalUsers,
    totalOperators,
    totalCrops,
    totalBatches,
    openBatches,
    totalOrders,
    pendingOrders,
    paidOrders,
    totalPayments,
    successfulPayments,
    failedPayments,
    revenueResult,
  ] = await Promise.all([
    userCollection.countDocuments(),
    userCollection.countDocuments({ role: "operator" }),
    Crop.countDocuments(),
    Batch.countDocuments(),
    Batch.countDocuments({ status: "open" }),
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: "pending" }),
    Order.countDocuments({ paymentStatus: "paid" }),
    Payment.countDocuments(),
    Payment.countDocuments({ status: "VALID" }),
    Payment.countDocuments({
      status: { $in: ["FAILED", "CANCELLED"] },
    }),
    Order.aggregate([
      { $match: { paymentStatus: "paid" } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
        },
      },
    ]),
  ]);

  return {
    users: {
      total: totalUsers,
      operators: totalOperators,
    },
    crops: {
      total: totalCrops,
    },
    batches: {
      total: totalBatches,
      open: openBatches,
    },
    orders: {
      total: totalOrders,
      pending: pendingOrders,
      paid: paidOrders,
    },
    payments: {
      total: totalPayments,
      successful: successfulPayments,
      failed: failedPayments,
    },
    totalRevenue: revenueResult[0]?.totalRevenue || 0,
  };
};

const getAllUsers = async () => {
  const userCollection = mongoose.connection.collection("user");

  return userCollection
    .find(
      {},
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          isVerified: 1,
          createdAt: 1,
        },
      }
    )
    .sort({ createdAt: -1 })
    .toArray();
};

const verifyOperator = async (userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID");
  }

  const userCollection = mongoose.connection.collection("user");

  const result = await userCollection.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(userId),
      role: "operator",
    },
    {
      $set: {
        isVerified: true,
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (!result) {
    throw new Error("Operator not found");
  }

  return result;
};

export const AdminServices = {
  getDashboardStats,
  getAllUsers,
  verifyOperator,
};