
import mongoose from "mongoose";
import Batch from "../batch/batch.model.js";
import Order from "./order.model.js";
import { IOrder } from "./order.interface.js";
import { NotificationServices } from "../notification/notification.service.js";

const createOrder = async (
  buyerId: string,
  batchId: string,
  quantityKg: number,
  deliveryDetails?: {
    buyerPhone?: string;
    deliveryDistrict?: string;
    deliveryAddress?: string;
  }
) => {
  if (!mongoose.Types.ObjectId.isValid(batchId)) {
    throw new Error("Invalid batch ID");
  }

  if (!Number.isInteger(quantityKg) || quantityKg <= 0) {
    throw new Error("Quantity must be a positive integer");
  }

  const batch = await Batch.findById(batchId);

  if (!batch) {
    throw new Error("Batch not found");
  }

  if (batch.approvalStatus !== "approved") {
    throw new Error("This batch has not been approved by admin yet");
  }

  if (batch.status !== "open") {
    throw new Error("This batch is not available for ordering");
  }

  if (new Date(batch.harvestDate) <= new Date()) {
    throw new Error("Harvest date has already passed");
  }

  if (quantityKg < batch.minOrderKg) {
    throw new Error(
      `Minimum order quantity is ${batch.minOrderKg} KG`
    );
  }

  if (quantityKg > batch.availableKg) {
    throw new Error("Requested quantity is not available");
  }

  const deliveryCharge =
    typeof batch.deliveryCharge === "number"
      ? batch.deliveryCharge
      : 60;

  const totalAmount =
    quantityKg * batch.pricePerKg + deliveryCharge;

  const tranId = `KH-${new mongoose.Types.ObjectId().toString()}`;

  const crop = await mongoose.connection
    .collection("crops")
    .findOne({ _id: batch.cropId });

  const buyer = await mongoose.connection
    .collection("user")
    .findOne(
      mongoose.Types.ObjectId.isValid(buyerId)
        ? { _id: new mongoose.Types.ObjectId(buyerId) }
        : { email: buyerId }
    );

  const orderPayload: IOrder = {
    buyerId,
    batchId: batch._id,
    batchTitle:
      typeof batch.title === "string" && batch.title
        ? batch.title
        : crop?.name?.toString() || "Harvest batch",
    cropName:
      typeof batch.cropName === "string" && batch.cropName
        ? batch.cropName
        : crop?.name?.toString() || "Crop",
    image:
      typeof batch.image === "string"
        ? batch.image
        : crop?.image?.toString() || "",
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail || "",
    farmName: batch.farmName || "",
    buyerName:
      typeof buyer?.name === "string" ? buyer.name : "",
    buyerEmail:
      typeof buyer?.email === "string" ? buyer.email : "",
    buyerPhone:
      deliveryDetails?.buyerPhone?.trim() ||
      (typeof buyer?.phone === "string" ? buyer.phone : ""),
    deliveryAddress:
      deliveryDetails?.deliveryAddress?.trim() ||
      (typeof buyer?.address === "string" ? buyer.address : ""),
    deliveryDistrict:
      deliveryDetails?.deliveryDistrict?.trim() ||
      (typeof buyer?.district === "string" ? buyer.district : ""),
    quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge,
    totalAmount,
    tranId,
    orderStatus: "pending",
    paymentStatus: "unpaid",
  };

  const operatorFilters = [];

  if (mongoose.Types.ObjectId.isValid(batch.operatorId)) {
    operatorFilters.push({
      _id: new mongoose.Types.ObjectId(batch.operatorId),
    });
  }

  if (batch.operatorEmail) {
    operatorFilters.push({ email: batch.operatorEmail });
  }

  if (operatorFilters.length === 0) {
    throw new Error("Batch operator could not be found");
  }

  const operator = await mongoose.connection
    .collection("user")
    .findOne(
      {
        role: "operator",
        $or: operatorFilters,
      },
      { projection: { _id: 1 } }
    );

  if (!operator) {
    throw new Error("Batch operator could not be found");
  }

  const session = await mongoose.startSession();

  try {
    const createdOrder = await session.withTransaction(async () => {
      const [order] = await Order.create([orderPayload], { session });

      if (!order) {
        throw new Error("Order creation failed");
      }

      await NotificationServices.createNotifications(
        [
          {
            recipientId: buyerId,
            recipientRole: "user",
            type: "order_placed",
            title: "Order placed",
            message: `Your order for ${quantityKg} kg of ${order.cropName} was placed. Complete payment to confirm it.`,
            href: "/dashboard/user/orders",
            entityId: order._id.toString(),
          },
          {
            recipientId: operator._id.toString(),
            recipientRole: "operator",
            type: "order_placed",
            title: "New order received",
            message: `${order.buyerName || "A buyer"} placed an order for ${quantityKg} kg of ${order.cropName}. Payment is pending.`,
            href: "/dashboard/operator",
            entityId: order._id.toString(),
          },
        ],
        session
      );

      return order;
    });

    if (!createdOrder) {
      throw new Error("Order creation failed");
    }

    return createdOrder;
  } finally {
    await session.endSession();
  }
};

const getBuyerOrders = async (
  buyerId: string,
  status?: string
) => {
  const query: Record<string, unknown> = { buyerId };

  if (status && status !== "all") {
    query.orderStatus = status;
  }

  return Order.find(query)
    .populate({
      path: "batchId",
      populate: {
        path: "cropId",
      },
    })
    .sort({ createdAt: -1 });
};

const getSingleOrder = async (
  orderId: string,
  buyerId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  const result = await Order.findOne({
    _id: orderId,
    buyerId,
  }).populate({
    path: "batchId",
    populate: {
      path: "cropId",
    },
  });

  if (!result) {
    throw new Error("Order not found");
  }

  return result;
};

// Operator: Get buyers from operator's batches
const getOperatorBuyers = async (operatorId: string) => {
  const batches = await Batch.find({ operatorId }).select("_id");

  const batchIds = batches.map((batch) => batch._id);

  const orders = await Order.find({
    batchId: { $in: batchIds },
  })
    .populate({
      path: "batchId",
      populate: {
        path: "cropId",
      },
    })
    .sort({ createdAt: -1 });

  // Get buyer information from Better Auth user collection
  const buyerIds = [
    ...new Set(orders.map((order) => order.buyerId)),
  ].filter((id) => mongoose.Types.ObjectId.isValid(id));

  const buyerObjectIds = buyerIds.map(
    (id) => new mongoose.Types.ObjectId(id)
  );

  const users = await mongoose.connection
    .collection("user")
    .find(
      { _id: { $in: buyerObjectIds } },
      { projection: { name: 1, email: 1 } }
    )
    .toArray();

  const buyerMap = new Map(
    users.map((user) => [
      user._id.toString(),
      {
        name: user.name,
        email: user.email,
      },
    ])
  );

  return orders.map((order) => ({
    ...order.toObject(),
    buyer: buyerMap.get(order.buyerId) || {
      name: "Unknown buyer",
      email: "",
    },
  }));
};

const getBuyerDashboardStats = async (buyerId: string) => {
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

  const [statsResults, monthlyOrderGroups] = await Promise.all([
    Order.aggregate([
      { $match: { buyerId } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          activeOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$orderStatus",
                    ["confirmed", "dispatched"],
                  ],
                },
                1,
                0,
              ],
            },
          },
          totalKgPurchased: { $sum: "$quantityKg" },
          totalSpent: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                "$totalAmount",
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          buyerId,
          createdAt: { $gte: firstMonth },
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
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);
  const stats = statsResults[0];

  const monthlyOrderCounts = new Map<number, number>();
  for (const item of monthlyOrderGroups) {
    monthlyOrderCounts.set(new Date(item._id).getTime(), item.orders);
  }

  const monthlyOrders = Array.from({ length: 6 }, (_, index) => {
    const month = new Date(
      Date.UTC(
        firstMonth.getUTCFullYear(),
        firstMonth.getUTCMonth() + index,
        1
      )
    );

    return {
      month: month.toISOString(),
      orders: monthlyOrderCounts.get(month.getTime()) ?? 0,
    };
  });

  return {
    totalOrders: stats?.totalOrders || 0,
    activeOrders: stats?.activeOrders || 0,
    totalKgPurchased: stats?.totalKgPurchased || 0,
    totalSpent: stats?.totalSpent || 0,
    monthlyOrders,
  };
};

const getOperatorBatchOrders = async (
  operatorId: string,
  batchId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(batchId)) {
    throw new Error("Invalid batch ID");
  }

  const batch = await Batch.findOne({
    _id: batchId,
    operatorId,
  }).populate("cropId");

  if (!batch) {
    throw new Error("Batch not found");
  }

  const orders = await Order.find({ batchId: batch._id })
    .sort({ createdAt: -1 });

  const buyerIds = [
    ...new Set(orders.map((order) => order.buyerId)),
  ].filter((id) => mongoose.Types.ObjectId.isValid(id));

  const users = await mongoose.connection
    .collection("user")
    .find(
      {
        _id: {
          $in: buyerIds.map(
            (id) => new mongoose.Types.ObjectId(id)
          ),
        },
      },
      {
        projection: {
          name: 1,
          email: 1,
          phone: 1,
          district: 1,
          address: 1,
        },
      }
    )
    .toArray();

  const buyerMap = new Map(
    users.map((user) => [
      user._id.toString(),
      {
        name: user.name,
        email: user.email,
        phone: user.phone,
        district: user.district,
        address: user.address,
      },
    ])
  );

  const buyerOrders = orders.map((order) => ({
    ...order.toObject(),
    buyer: buyerMap.get(order.buyerId) || {
      name: "Unknown buyer",
      email: "",
      phone: "",
      district: "",
      address: "",
    },
  }));

  const summary = buyerOrders.reduce(
    (result, order) => {
      result.totalOrders += 1;
      result.totalKgSold += order.quantityKg;
      result.revenue +=
        order.paymentStatus === "paid" ? order.totalAmount : 0;
      return result;
    },
    {
      totalOrders: 0,
      totalKgSold: 0,
      kgLeft: batch.availableKg,
      revenue: 0,
    }
  );

  return {
    batch,
    summary,
    orders: buyerOrders,
  };
};

export const OrderServices = {
  createOrder,
  getBuyerOrders,
  getSingleOrder,
  getOperatorBuyers,
  getBuyerDashboardStats,
  getOperatorBatchOrders,
};
