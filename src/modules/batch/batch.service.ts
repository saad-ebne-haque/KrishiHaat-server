
import mongoose from "mongoose";
import Batch from "./batch.model.js";
import Crop from "../crop/crop.model.js";
import { IBatch } from "./batch.interface.js";
import Order from "../order/order.model.js";
import Payment from "../payment/payment.model.js";
import { NotificationServices } from "../notification/notification.service.js";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateBatchNumbers = (
  totalKg: number,
  pricePerKg: number,
  minOrderKg: number,
  soldKg = 0
) => {
  if (
    !Number.isFinite(totalKg) ||
    !Number.isInteger(totalKg) ||
    !Number.isFinite(pricePerKg) ||
    !Number.isFinite(minOrderKg) ||
    !Number.isInteger(minOrderKg) ||
    totalKg <= 0 ||
    totalKg < soldKg ||
    pricePerKg <= 0 ||
    minOrderKg <= 0 ||
    minOrderKg > totalKg
  ) {
    throw new Error("Invalid batch information");
  }
};

const validateHarvestDate = (value: Date | string) => {
  const harvestDate = new Date(value);

  if (
    Number.isNaN(harvestDate.getTime()) ||
    harvestDate <= new Date()
  ) {
    throw new Error("Harvest date must be a valid future date");
  }

  return harvestDate;
};

const createBatch = async (payload: IBatch) => {
  if (!mongoose.Types.ObjectId.isValid(String(payload.cropId))) {
    throw new Error("Invalid crop ID");
  }

  validateBatchNumbers(
    payload.totalKg,
    payload.pricePerKg,
    payload.minOrderKg
  );

  const harvestDate = validateHarvestDate(payload.harvestDate);

  const crop = await Crop.findById(payload.cropId);

  if (!crop || !crop.isActive) {
    throw new Error("Crop not found or inactive");
  }

  const operator = await mongoose.connection
    .collection("user")
    .findOne(
      payload.operatorId.length === 24
        ? {
            $or: [
              { _id: new mongoose.Types.ObjectId(payload.operatorId) },
              { email: payload.operatorId },
            ],
          }
        : { email: payload.operatorId }
    );

  const batchPayload: IBatch = {
    ...payload,
    cropName: crop.name,
    category: crop.category,
    image: payload.image || crop.image,
    operatorName:
      typeof operator?.name === "string"
        ? operator.name
        : "Operator",
    operatorEmail:
      typeof operator?.email === "string"
        ? operator.email
        : payload.operatorId,
    farmName:
      typeof operator?.farmName === "string"
        ? operator.farmName
        : "",
    harvestDate,
    availableKg: payload.totalKg,
    soldKg: 0,
    status: "open",
    approvalStatus: "pending",
  };

  const admins = await mongoose.connection
    .collection("user")
    .find({ role: "admin" }, { projection: { _id: 1 } })
    .toArray();

  const session = await mongoose.startSession();

  try {
    const createdBatch = await session.withTransaction(async () => {
      const [batch] = await Batch.create([batchPayload], { session });

      if (!batch) {
        throw new Error("Batch creation failed");
      }

      await NotificationServices.createNotifications(
        admins.map((admin) => ({
          recipientId: admin._id.toString(),
          recipientRole: "admin" as const,
          type: "batch_submitted" as const,
          title: "Batch awaiting review",
          message: `${batch.operatorName} submitted ${batch.title} for approval.`,
          href: "/dashboard/admin/batches",
          entityId: batch._id.toString(),
        })),
        session
      );

      return batch;
    });

    if (!createdBatch) {
      throw new Error("Batch creation failed");
    }

    return createdBatch;
  } finally {
    await session.endSession();
  }
};

// Public: Server-side search, filter and sort for approved batches.
const getAllBatches = async (query: {
  search?: string;
  category?: string;
  district?: string;
  sort?: string;
  page?: number;
  limit?: number;
}) => {
  const baseQuery: Record<string, unknown> = {
    status: "open",
    approvalStatus: "approved",
    availableKg: { $gt: 0 },
  };

  if (query.category?.trim()) {
    const crops = await Crop.find({
      category: { $regex: `^${escapeRegex(query.category.trim())}$`, $options: "i" },
      isActive: true,
    }).select("_id");

    baseQuery.cropId = {
      $in: crops.map((crop) => crop._id),
    };
  }

  if (query.district?.trim()) {
    baseQuery.location = {
      $regex: escapeRegex(query.district.trim()),
      $options: "i",
    };
  }

  if (query.search?.trim()) {
    const search = escapeRegex(query.search.trim());
    const crops = await Crop.find({
      $or: [
        { name: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
      ],
      isActive: true,
    }).select("_id");

    baseQuery.$or = [
      { description: { $regex: search, $options: "i" } },
      { location: { $regex: search, $options: "i" } },
      { cropId: { $in: crops.map((crop) => crop._id) } },
    ];
  }

  const sortBy: Record<string, 1 | -1> =
    query.sort === "price-asc"
      ? { pricePerKg: 1, createdAt: -1 }
      : query.sort === "price-desc"
        ? { pricePerKg: -1, createdAt: -1 }
        : query.sort === "harvest-soon"
          ? { harvestDate: 1, createdAt: -1 }
          : { createdAt: -1 };

  const page = Math.max(1, query.page || 1);
  const limit = Math.max(1, Math.min(50, query.limit || 9));

  const [batches, total] = await Promise.all([
    Batch.find(baseQuery)
    .populate("cropId")
      .sort(sortBy)
      .skip((page - 1) * limit)
      .limit(limit),
    Batch.countDocuments(baseQuery),
  ]);

  return {
    batches,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};

// Admin: Get all batches.
const getAllBatchesForAdmin = async () => {
  return Batch.find()
    .populate("cropId")
    .sort({ createdAt: -1 });
};

// Public: Only admin-approved batch details.
const getSingleBatch = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const result = await Batch.findOne({
    _id: id,
    approvalStatus: "approved",
  }).populate("cropId");

  if (!result) {
    throw new Error("Batch not found or not available");
  }

  return result;
};

// Operator: Get own batches.
const getOperatorBatches = async (operatorId: string) => {
  return Batch.find({ operatorId })
    .populate("cropId")
    .sort({ createdAt: -1 });
};

// Operator: Get own batch details, including pending/rejected.
const getOperatorBatchDetails = async (
  id: string,
  operatorId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const result = await Batch.findOne({
    _id: id,
    operatorId,
  }).populate("cropId");

  if (!result) {
    throw new Error("Batch not found");
  }

  return result;
};

// Operator: Update own open batch.
const updateBatch = async (
  id: string,
  operatorId: string,
  payload: Partial<IBatch>
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const editableFields = [
    "cropId",
    "totalKg",
    "pricePerKg",
    "minOrderKg",
    "harvestDate",
    "location",
    "description",
  ];

  const hasEditableField = editableFields.some(
    (field) => payload[field as keyof IBatch] !== undefined
  );

  if (!hasEditableField) {
    throw new Error("No valid batch information provided");
  }

  if (
    payload.location !== undefined &&
    (typeof payload.location !== "string" ||
      !payload.location.trim())
  ) {
    throw new Error("Location cannot be empty");
  }

  if (
    payload.description !== undefined &&
    (typeof payload.description !== "string" ||
      !payload.description.trim())
  ) {
    throw new Error("Description cannot be empty");
  }

  if (
    payload.cropId !== undefined &&
    !mongoose.Types.ObjectId.isValid(String(payload.cropId))
  ) {
    throw new Error("Invalid crop ID");
  }

  const session = await mongoose.startSession();

  let updatedBatch: mongoose.HydratedDocument<IBatch> | null = null;

  try {
    await session.withTransaction(async () => {
      const batch = await Batch.findOne({
        _id: id,
        operatorId,
      }).session(session);

      if (!batch) {
        throw new Error("Batch not found");
      }

      if (batch.status !== "open") {
        throw new Error("Only open batches can be updated");
      }

      // Prevent editing after confirmed orders exist.
      if (batch.soldKg > 0) {
        throw new Error(
          "Cannot edit a batch after orders have been confirmed"
        );
      }

      const totalKg = payload.totalKg ?? batch.totalKg;
      const pricePerKg = payload.pricePerKg ?? batch.pricePerKg;
      const minOrderKg = payload.minOrderKg ?? batch.minOrderKg;

      validateBatchNumbers(
        totalKg,
        pricePerKg,
        minOrderKg,
        batch.soldKg
      );

      const harvestDate =
        payload.harvestDate !== undefined
          ? validateHarvestDate(payload.harvestDate)
          : batch.harvestDate;

      if (payload.cropId !== undefined) {
        const crop = await Crop.findById(payload.cropId).session(
          session
        );

        if (!crop || !crop.isActive) {
          throw new Error("Crop not found or inactive");
        }

        batch.cropId = new mongoose.Types.ObjectId(
          String(payload.cropId)
        );
      }

      // Find existing unpaid orders.
      const pendingOrders = await Order.find({
        batchId: batch._id,
        orderStatus: "pending",
        paymentStatus: "unpaid",
      })
        .select("_id")
        .session(session);

      const pendingOrderIds = pendingOrders.map(
        (order) => order._id
      );

      // Prevent editing while payment is being processed.
      if (pendingOrderIds.length > 0) {
        const activePayment = await Payment.exists({
          orderId: { $in: pendingOrderIds },
          status: "PENDING",
        }).session(session);

        if (activePayment) {
          throw new Error(
            "Cannot edit this batch while a payment is being processed"
          );
        }
      }

      if (payload.totalKg !== undefined) {
        batch.totalKg = totalKg;
        batch.availableKg = totalKg - batch.soldKg;
      }

      if (payload.pricePerKg !== undefined) {
        batch.pricePerKg = pricePerKg;
      }

      if (payload.minOrderKg !== undefined) {
        batch.minOrderKg = minOrderKg;
      }

      if (payload.harvestDate !== undefined) {
        batch.harvestDate = harvestDate;
      }

      if (payload.location !== undefined) {
        batch.location = payload.location.trim();
      }

      if (payload.description !== undefined) {
        batch.description = payload.description.trim();
      }

      // Cancel old unpaid orders to prevent stale order information.
      if (pendingOrderIds.length > 0) {
        await Order.updateMany(
          {
            _id: { $in: pendingOrderIds },
            orderStatus: "pending",
            paymentStatus: "unpaid",
          },
          {
            $set: {
              orderStatus: "cancelled",
              paymentStatus: "failed",
            },
          },
          { session }
        );
      }

      // Every edit requires fresh admin approval.
      batch.approvalStatus = "pending";

      await batch.save({ session });

      const admins = await mongoose.connection
        .collection("user")
        .find({ role: "admin" }, { projection: { _id: 1 }, session })
        .toArray();

      await NotificationServices.createNotifications(
        admins.map((admin) => ({
          recipientId: admin._id.toString(),
          recipientRole: "admin" as const,
          type: "batch_submitted" as const,
          title: "Updated batch awaiting review",
          message: `${batch.operatorName} updated ${batch.title} and resubmitted it for approval.`,
          href: "/dashboard/admin/batches",
          entityId: batch._id.toString(),
        })),
        session
      );

      updatedBatch = batch;
    });
  } finally {
    await session.endSession();
  }

  if (!updatedBatch) {
    throw new Error("Batch update failed");
  }

  return updatedBatch;
};

// Operator: Update batch status.
const updateBatchStatus = async (
  id: string,
  operatorId: string,
  status: "dispatched" | "delivered" | "cancelled"
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const session = await mongoose.startSession();

  let updatedBatch = null;

  try {
    await session.withTransaction(async () => {
      const batch = await Batch.findOne({
        _id: id,
        operatorId,
      }).session(session);

      if (!batch) {
        throw new Error("Batch not found");
      }

      if (batch.approvalStatus !== "approved") {
        throw new Error("Batch must be approved by admin first");
      }

      const allowedTransitions: Record<string, string[]> = {
        open: ["dispatched", "cancelled"],
        dispatched: ["delivered"],
      };

      if (!allowedTransitions[batch.status]?.includes(status)) {
        throw new Error("Invalid batch status transition");
      }

      // Atomically update batch status.
      updatedBatch = await Batch.findOneAndUpdate(
        {
          _id: batch._id,
          operatorId,
          status: batch.status,
          approvalStatus: "approved",
        },
        {
          status,
        },
        {
          new: true,
          session,
        }
      );

      if (!updatedBatch) {
        throw new Error("Batch status was changed by another request");
      }

      if (status === "dispatched") {
        const confirmedOrders = await Order.find({
          batchId: batch._id,
          orderStatus: "confirmed",
        }).session(session);
        const unpaidOrders = await Order.find({
          batchId: batch._id,
          orderStatus: "pending",
          paymentStatus: "unpaid",
        }).session(session);

        // Confirmed orders move to dispatched.
        await Order.updateMany(
          {
            batchId: batch._id,
            orderStatus: "confirmed",
          },
          {
            $set: {
              orderStatus: "dispatched",
            },
          },
          { session }
        );

        // Pending unpaid orders cannot continue after dispatch.
        await Order.updateMany(
          {
            batchId: batch._id,
            orderStatus: "pending",
            paymentStatus: "unpaid",
          },
          {
            $set: {
              orderStatus: "failed",
              paymentStatus: "failed",
            },
          },
          { session }
        );

        await NotificationServices.createNotifications(
          [
            ...confirmedOrders.map((order) => ({
              recipientId: order.buyerId,
              recipientRole: "user" as const,
              type: "order_dispatched" as const,
              title: "Your harvest is on its way",
              message: `${batch.title} has been dispatched. Track the order from your order history.`,
              href: "/dashboard/user/orders",
              entityId: order._id.toString(),
            })),
            ...unpaidOrders.map((order) => ({
              recipientId: order.buyerId,
              recipientRole: "user" as const,
              type: "order_cancelled" as const,
              title: "Unpaid order closed",
              message: `${batch.title} was dispatched before payment completed, so this order can no longer be paid.`,
              href: "/dashboard/user/orders",
              entityId: order._id.toString(),
            })),
          ],
          session
        );
      }

      if (status === "delivered") {
        const dispatchedOrders = await Order.find({
          batchId: batch._id,
          orderStatus: "dispatched",
        }).session(session);

        await Order.updateMany(
          {
            batchId: batch._id,
            orderStatus: "dispatched",
          },
          {
            $set: {
              orderStatus: "delivered",
            },
          },
          { session }
        );

        await NotificationServices.createNotifications(
          dispatchedOrders.map((order) => ({
            recipientId: order.buyerId,
            recipientRole: "user" as const,
            type: "order_delivered" as const,
            title: "Harvest delivered",
            message: `${batch.title} has been marked as delivered.`,
            href: "/dashboard/user/orders",
            entityId: order._id.toString(),
          })),
          session
        );
      }

      if (status === "cancelled") {
        const confirmedOrders = await Order.find({
          batchId: batch._id,
          orderStatus: "confirmed",
        }).session(session);
        const unpaidOrders = await Order.find({
          batchId: batch._id,
          orderStatus: "pending",
          paymentStatus: "unpaid",
        }).session(session);

        // Confirmed orders require refunds.
        await Order.updateMany(
          {
            batchId: batch._id,
            orderStatus: "confirmed",
          },
          {
            $set: {
              orderStatus: "cancelled",
              paymentStatus: "refund_pending",
            },
          },
          { session }
        );

        // Unpaid pending orders cannot continue after cancellation.
        await Order.updateMany(
          {
            batchId: batch._id,
            orderStatus: "pending",
            paymentStatus: "unpaid",
          },
          {
            $set: {
              orderStatus: "failed",
              paymentStatus: "failed",
            },
          },
          { session }
        );

        await NotificationServices.createNotifications(
          [
            ...confirmedOrders.map((order) => ({
              recipientId: order.buyerId,
              recipientRole: "user" as const,
              type: "refund_pending" as const,
              title: "Harvest cancelled — refund pending",
              message: `${batch.title} was cancelled. Your paid order is marked for a refund.`,
              href: "/dashboard/user/orders",
              entityId: order._id.toString(),
            })),
            ...unpaidOrders.map((order) => ({
              recipientId: order.buyerId,
              recipientRole: "user" as const,
              type: "order_cancelled" as const,
              title: "Order cancelled",
              message: `${batch.title} was cancelled before payment completed.`,
              href: "/dashboard/user/orders",
              entityId: order._id.toString(),
            })),
          ],
          session
        );
      }
    });
  } finally {
    await session.endSession();
  }

  return updatedBatch;
};

// Operator: Delete own batch.
const deleteBatch = async (
  id: string,
  operatorId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findOne({
    _id: id,
    operatorId,
  });

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.status !== "open") {
    throw new Error("Only open batches can be deleted");
  }

  // Preserve order and payment history.
  const existingOrders = await Order.exists({
    batchId: batch._id,
  });

  if (existingOrders) {
    throw new Error(
      "Cannot delete a batch with existing orders"
    );
  }

  await batch.deleteOne();

  return batch;
};

const getOperatorDashboardStats = async (operatorId: string) => {
  const now = new Date();
  const currentMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );
  const firstMonth = new Date(
    Date.UTC(
      currentMonth.getUTCFullYear(),
      currentMonth.getUTCMonth() - 5,
      1
    )
  );

  const [batchStatsResults, paidOrders, monthlyRevenueGroups] =
    await Promise.all([
    Batch.aggregate([
      {
        $match: {
          operatorId,
        },
      },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          openBatches: {
            $sum: {
              $cond: [{ $eq: ["$status", "open"] }, 1, 0],
            },
          },
          totalKgSold: { $sum: "$soldKg" },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
        },
      },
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
        $match: {
          "batch.operatorId": operatorId,
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          paidOrders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
          createdAt: { $gte: firstMonth },
        },
      },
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
        $match: {
          "batch.operatorId": operatorId,
        },
      },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: "$createdAt",
              unit: "month",
              timezone: "UTC",
            },
          },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    ]);
  const batchStats = batchStatsResults[0];

  const monthlyRevenueByMonth = new Map<number, number>();
  for (const item of monthlyRevenueGroups) {
    monthlyRevenueByMonth.set(new Date(item._id).getTime(), item.revenue);
  }

  const monthlyRevenue = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(
      Date.UTC(
        firstMonth.getUTCFullYear(),
        firstMonth.getUTCMonth() + index,
        1
      )
    );

    return {
      month: month.toISOString(),
      revenue: monthlyRevenueByMonth.get(month.getTime()) ?? 0,
    };
  });

  return {
    totalBatches: batchStats?.totalBatches || 0,
    openBatches: batchStats?.openBatches || 0,
    totalKgSold: batchStats?.totalKgSold || 0,
    totalRevenue: paidOrders[0]?.totalRevenue || 0,
    paidOrders: paidOrders[0]?.paidOrders || 0,
    monthlyRevenue,
  };
};

export const BatchServices = {
  createBatch,
  getAllBatches,
  getAllBatchesForAdmin,
  getSingleBatch,
  getOperatorBatches,
  getOperatorBatchDetails,
  updateBatch,
  updateBatchStatus,
  deleteBatch,
  getOperatorDashboardStats,
};
