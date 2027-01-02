
import mongoose from "mongoose";

import Crop from "../crop/crop.model.js";
import Batch from "../batch/batch.model.js";
import Order from "../order/order.model.js";
import Payment from "../payment/payment.model.js";

const getDashboardStats = async () => {
  const userCollection = mongoose.connection.collection("user");
  const now = new Date();
  const currentHour = new Date(now);
  currentHour.setUTCMinutes(0, 0, 0);
  const firstHour = new Date(currentHour.getTime() - 23 * 60 * 60 * 1000);
  const hourlyBuckets = Array.from(
    { length: 24 },
    (_, index) => new Date(firstHour.getTime() + index * 60 * 60 * 1000)
  );

  const [
    totalUsers,
    totalOperators,
    pendingOperators,
    totalCrops,
    totalBatches,
    openBatches,
    pendingApprovalBatches,
    totalOrders,
    pendingOrders,
    paidOrders,
    totalPayments,
    successfulPayments,
    failedPayments,
    revenueResult,
    monthlyOrders,
    hourlyOrders,
    categoryRevenue,
  ] = await Promise.all([
    userCollection.countDocuments(),
    userCollection.countDocuments({ role: "operator" }),
    userCollection.countDocuments({
      role: "operator",
      isVerified: false,
    }),
    Crop.countDocuments(),
    Batch.countDocuments(),
    Batch.countDocuments({ status: "open" }),
    Batch.countDocuments({
      status: "open",
      $or: [
        { approvalStatus: "pending" },
        { approvalStatus: { $exists: false } },
      ],
    }),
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
    Order.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(now.getFullYear(), 0, 1),
          },
        },
      },
      {
        $group: {
          _id: { $month: "$createdAt" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { "_id": 1 } },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: firstHour },
        },
      },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: "$createdAt",
              unit: "hour",
              timezone: "UTC",
            },
          },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: "paid" } },
      {
        $lookup: {
          from: "batches",
          localField: "batchId",
          foreignField: "_id",
          as: "batch",
        },
      },
      { $unwind: "$batch" },
      {
        $lookup: {
          from: "crops",
          localField: "batch.cropId",
          foreignField: "_id",
          as: "crop",
        },
      },
      { $unwind: "$crop" },
      {
        $group: {
          _id: "$crop.category",
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
  ]);

  const hourlyOrderCounts = new Map<number, number>();
  for (const item of hourlyOrders) {
    hourlyOrderCounts.set(new Date(item._id).getTime(), item.orders);
  }

  return {
    users: {
      total: totalUsers,
      operators: totalOperators,
      pendingOperators,
    },
    crops: {
      total: totalCrops,
    },
    batches: {
      total: totalBatches,
      open: openBatches,
      pendingApproval: pendingApprovalBatches,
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
    monthlyOrders: monthlyOrders.map((item) => ({
      month: item._id,
      orders: item.orders,
    })),
    hourlyOrders: hourlyBuckets.map((hour) => ({
      hour: hour.toISOString(),
      orders: hourlyOrderCounts.get(hour.getTime()) ?? 0,
    })),
    revenueByCategory: categoryRevenue.map((item) => ({
      category: item._id || "Uncategorized",
      revenue: item.revenue,
      orders: item.orders,
    })),
  };
};

// Admin: Get all users.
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

// Admin: Verify operator.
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

// Admin: Get pending batches, including legacy records.
const getPendingBatches = async () => {
  return Batch.find({
    status: "open",
    $or: [
      { approvalStatus: "pending" },
      { approvalStatus: { $exists: false } },
    ],
  })
    .populate("cropId")
    .sort({ createdAt: -1 });
};

// Admin: Approve a pending batch.
const approveBatch = async (batchId: string) => {
  if (!mongoose.Types.ObjectId.isValid(batchId)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findOne({
    _id: batchId,
    status: "open",
    $or: [
      { approvalStatus: "pending" },
      { approvalStatus: { $exists: false } },
    ],
  });

  if (!batch) {
    throw new Error("Pending batch not found or already reviewed");
  }

  const crop = await Crop.findById(batch.cropId);

  if (!crop || !crop.isActive) {
    throw new Error("Cannot approve batch: crop is inactive or unavailable");
  }

  if (
    !batch.harvestDate ||
    new Date(batch.harvestDate) <= new Date()
  ) {
    throw new Error("Cannot approve batch: harvest date has passed");
  }

  if (batch.availableKg <= 0) {
    throw new Error("Cannot approve batch without available stock");
  }

  // Atomic approval prevents duplicate review actions.
  const result = await Batch.findOneAndUpdate(
    {
      _id: batchId,
      status: "open",
      harvestDate: { $gt: new Date() },
      availableKg: { $gt: 0 },
      $or: [
        { approvalStatus: "pending" },
        { approvalStatus: { $exists: false } },
      ],
    },
    {
      $set: {
        approvalStatus: "approved",
      },
    },
    {
      new: true,
      runValidators: true,
    }
  ).populate("cropId");

  if (!result) {
    throw new Error("Batch could not be approved. Please review it again.");
  }

  return result;
};

// Admin: Reject a pending batch.
const rejectBatch = async (batchId: string) => {
  if (!mongoose.Types.ObjectId.isValid(batchId)) {
    throw new Error("Invalid batch ID");
  }

  const result = await Batch.findOneAndUpdate(
    {
      _id: batchId,
      status: "open",
      $or: [
        { approvalStatus: "pending" },
        { approvalStatus: { $exists: false } },
      ],
    },
    {
      $set: {
        approvalStatus: "rejected",
      },
    },
    {
      new: true,
      runValidators: true,
    }
  ).populate("cropId");

  if (!result) {
    throw new Error("Pending batch not found or already reviewed");
  }

  return result;
};

export const AdminServices = {
  getDashboardStats,
  getAllUsers,
  verifyOperator,
  getPendingBatches,
  approveBatch,
  rejectBatch,
};
