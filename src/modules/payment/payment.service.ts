
import axios from "axios";
import mongoose from "mongoose";

import Order from "../order/order.model.js";
import Batch from "../batch/batch.model.js";
import Payment from "./payment.model.js";
import { NotificationServices } from "../notification/notification.service.js";

const initiatePayment = async (
  orderId: string,
  buyerId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error("Invalid order ID");
  }

  const order = await Order.findOne({
    _id: orderId,
    buyerId,
  });

  if (!order) {
    throw new Error("Order not found");
  }

  const canPay =
    (order.orderStatus === "pending" &&
      order.paymentStatus === "unpaid") ||
    (order.orderStatus === "failed" &&
      order.paymentStatus === "failed");

  if (!canPay) {
    throw new Error("This order cannot be paid");
  }

  const batch = await Batch.findById(order.batchId);

  if (
    !batch ||
    batch.approvalStatus !== "approved" ||
    batch.status !== "open" ||
    batch.harvestDate <= new Date() ||
    batch.availableKg < order.quantityKg
  ) {
    throw new Error("This batch is not available for payment");
  }

  const existingPayment = await Payment.findOne({
    orderId: order._id,
  });

  if (existingPayment?.status === "PENDING") {
    throw new Error("A payment is already pending");
  }

  if (existingPayment?.status === "VALID") {
    throw new Error("This order has already been paid");
  }

  const tranId = `KH-${new mongoose.Types.ObjectId().toString()}`;

  let payment;

  if (existingPayment) {
    payment = await Payment.findOneAndUpdate(
      {
        _id: existingPayment._id,
        status: { $in: ["FAILED", "CANCELLED"] },
      },
      {
        tranId,
        amount: order.totalAmount,
        currency: "BDT",
        status: "PENDING",
        valId: null,
        bankTranId: null,
        cardType: null,
        paymentGatewayData: null,
      },
      {
        returnDocument: "after",
      }
    );

    if (!payment) {
      throw new Error("Payment is already being processed");
    }
  } else {
    try {
      payment = await Payment.create({
        orderId: order._id,
        batchId: order.batchId,
        buyerId,
        buyerEmail:
          typeof order.buyerEmail === "string"
            ? order.buyerEmail
            : "",
        operatorEmail:
          typeof order.operatorEmail === "string"
            ? order.operatorEmail
            : "",
        cropName:
          typeof order.cropName === "string"
            ? order.cropName
            : "",
        tranId,
        amount: order.totalAmount,
        currency: "BDT",
        status: "PENDING",
      });
    } catch (error) {
      if (
        error instanceof mongoose.mongo.MongoServerError &&
        error.code === 11000
      ) {
        throw new Error("A payment is already being processed");
      }

      throw error;
    }
  }

  const backendUrl = process.env.BACKEND_URL;
  const paymentUrl = process.env.SSL_PAYMENT_URL;

  if (
    !process.env.STORE_ID ||
    !process.env.STORE_PASSWORD ||
    !backendUrl ||
    !paymentUrl
  ) {
    await Payment.findOneAndUpdate(
      { _id: payment._id, status: "PENDING" },
      { status: "FAILED" }
    );

    throw new Error("SSLCommerz environment variables are missing");
  }

  const paymentData: Record<string, string> = {
    store_id: process.env.STORE_ID,
    store_passwd: process.env.STORE_PASSWORD,
    total_amount: String(order.totalAmount),
    currency: "BDT",
    tran_id: tranId,

    success_url: `${backendUrl}/api/v1/payments/success`,
    fail_url: `${backendUrl}/api/v1/payments/fail`,
    cancel_url: `${backendUrl}/api/v1/payments/cancel`,
    ipn_url: `${backendUrl}/api/v1/payments/ipn`,

    shipping_method: "NO",
    product_name: "Fresh Farm Products",
    product_category: "Agriculture",
    product_profile: "general",

    cus_name: "KrishiHaat Buyer",
    cus_email: "buyer@krishihaat.com",
    cus_add1: "Dhaka",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: "01700000000",

    value_a: order._id.toString(),
  };

  // Reset failed order before exposing the gateway URL.
  const isRetry = order.orderStatus === "failed";

  if (isRetry) {
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        buyerId,
        orderStatus: "failed",
        paymentStatus: "failed",
      },
      {
        orderStatus: "pending",
        paymentStatus: "unpaid",
      },
      {
        returnDocument: "after",
      }
    );

    if (!updatedOrder) {
      await Payment.findOneAndUpdate(
        { _id: payment._id, status: "PENDING" },
        { status: "FAILED" }
      );

      throw new Error("Unable to reset order for payment retry");
    }
  }

  try {
    const response = await axios.post(
      `${paymentUrl}/gwprocess/v4/api.php`,
      new URLSearchParams(paymentData),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 20000,
      }
    );

    if (
      response.data.status !== "SUCCESS" ||
      !response.data.GatewayPageURL
    ) {
      throw new Error(
        response.data.failedreason || "Payment initialization failed"
      );
    }

    return {
      paymentUrl: response.data.GatewayPageURL,
      paymentId: payment._id,
      tranId,
    };
  } catch (error) {
    await Payment.findOneAndUpdate(
      {
        _id: payment._id,
        status: "PENDING",
      },
      {
        status: "FAILED",
      }
    );

    // Restore the failed order if gateway initialization fails.
    if (isRetry) {
      await Order.findOneAndUpdate(
        {
          _id: order._id,
          orderStatus: "pending",
          paymentStatus: "unpaid",
        },
        {
          orderStatus: "failed",
          paymentStatus: "failed",
        }
      );
    }

    throw error;
  }
};

// Verify payment directly with SSLCommerz server.
const validatePayment = async (
  payload: Record<string, unknown>
) => {
  const tranId = payload.tran_id;
  const valId = payload.val_id;

  if (
    typeof tranId !== "string" ||
    typeof valId !== "string" ||
    payload.status !== "VALID"
  ) {
    throw new Error("Invalid payment callback");
  }

  const payment = await Payment.findOne({
    tranId,
    status: "PENDING",
  });

  if (!payment) {
    // Allow repeated successful callbacks without processing twice.
    const alreadyProcessed = await Payment.findOne({
      tranId,
      status: "VALID",
    });

    if (alreadyProcessed) {
      return Order.findById(alreadyProcessed.orderId);
    }

    throw new Error("Pending payment not found");
  }

  const validationUrl = process.env.SSL_VALIDATION_URL;

  if (
    !validationUrl ||
    !process.env.STORE_ID ||
    !process.env.STORE_PASSWORD
  ) {
    throw new Error("Payment validation configuration is missing");
  }

  // Verify the transaction directly with SSLCommerz.
  const validationResponse = await axios.get(validationUrl, {
    params: {
      val_id: valId,
      store_id: process.env.STORE_ID,
      store_passwd: process.env.STORE_PASSWORD,
      format: "json",
    },
    timeout: 20000,
  });

  const validation = validationResponse.data;

  if (!["VALID", "VALIDATED"].includes(validation.status)) {
    throw new Error("SSLCommerz payment validation failed");
  }

  const validatedAmount = Number(validation.amount);
  const storeAmount = Number(validation.store_amount);

  // Validate all important gateway transaction information.
  if (
    validation.tran_id !== payment.tranId ||
    !Number.isFinite(validatedAmount) ||
    validatedAmount !== payment.amount ||
    !Number.isFinite(storeAmount) ||
    storeAmount <= 0 ||
    storeAmount > payment.amount ||
    validation.currency !== "BDT" ||
    validation.currency_type !== "BDT" ||
    validation.val_id !== valId
  ) {
    throw new Error("Payment information mismatch");
  }

  const order = await Order.findById(payment.orderId);

  if (!order) {
    throw new Error("Order not found");
  }

  if (
    order.buyerId !== payment.buyerId ||
    order.totalAmount !== payment.amount
  ) {
    throw new Error("Order and payment information mismatch");
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // Atomically claim this pending payment.
      const updatedPayment = await Payment.findOneAndUpdate(
        {
          _id: payment._id,
          status: "PENDING",
        },
        {
          status: "VALID",
          valId,
          bankTranId: validation.bank_tran_id,
          cardType: validation.card_type,
          paymentGatewayData: validation,
        },
        {
          returnDocument: "after",
          session,
        }
      );

      if (!updatedPayment) {
        throw new Error("Payment has already been processed");
      }

      const currentOrder = await Order.findById(
        order._id
      ).session(session);

      if (!currentOrder) {
        throw new Error("Order not found");
      }

      if (currentOrder.paymentStatus === "paid") {
        throw new Error("Order has already been paid");
      }

      if (
        currentOrder.buyerId !== payment.buyerId ||
        currentOrder.totalAmount !== payment.amount
      ) {
        throw new Error("Order and payment information mismatch");
      }

      // Only a pending unpaid order can consume available stock.
      const canConfirmOrder =
        currentOrder.orderStatus === "pending" &&
        currentOrder.paymentStatus === "unpaid";

      if (canConfirmOrder) {
        // Atomic stock decrement prevents overselling.
        const updatedBatch = await Batch.findOneAndUpdate(
          {
            _id: currentOrder.batchId,
            approvalStatus: "approved",
            status: "open",
            harvestDate: { $gt: new Date() },
            availableKg: { $gte: currentOrder.quantityKg },
          },
          {
            $inc: {
              availableKg: -currentOrder.quantityKg,
              soldKg: currentOrder.quantityKg,
            },
          },
          {
            returnDocument: "after",
            session,
          }
        );

        if (updatedBatch) {
          const confirmedOrder = await Order.findOneAndUpdate(
            {
              _id: currentOrder._id,
              orderStatus: "pending",
              paymentStatus: "unpaid",
            },
            {
              orderStatus: "confirmed",
              paymentStatus: "paid",
            },
            {
              returnDocument: "after",
              session,
            }
          );

          if (!confirmedOrder) {
            throw new Error("Unable to confirm order");
          }

          const operator = currentOrder.operatorEmail
            ? await mongoose.connection.collection("user").findOne(
                {
                  email: currentOrder.operatorEmail,
                  role: "operator",
                },
                {
                  projection: { _id: 1 },
                  session,
                }
              )
            : null;

          await NotificationServices.createNotifications(
            [
              {
                recipientId: currentOrder.buyerId,
                recipientRole: "user",
                type: "payment_success",
                title: "Payment successful",
                message: `Your ${currentOrder.cropName} order has been confirmed.`,
                href: "/dashboard/user/orders",
                entityId: currentOrder._id.toString(),
              },
              ...(operator
                ? [
                    {
                      recipientId: operator._id.toString(),
                      recipientRole: "operator" as const,
                      type: "order_paid" as const,
                      title: "Order payment received",
                      message: `Payment was received for ${currentOrder.cropName} (${currentOrder.quantityKg} kg).`,
                      href: "/dashboard/operator",
                      entityId: currentOrder._id.toString(),
                    },
                  ]
                : []),
            ],
            session
          );

          return;
        }
      }

      // Payment received, but order cannot be fulfilled.
      // Keep the successful payment record and mark refund as pending.
      const refundPendingOrder = await Order.findByIdAndUpdate(
        currentOrder._id,
        {
          orderStatus: "cancelled",
          paymentStatus: "refund_pending",
        },
        { returnDocument: "after", session }
      );

      if (!refundPendingOrder) {
        throw new Error("Unable to mark order refund as pending");
      }

      await NotificationServices.createNotifications(
        [
          {
            recipientId: currentOrder.buyerId,
            recipientRole: "user",
            type: "refund_pending",
            title: "Refund pending",
            message: `Payment was received, but your ${currentOrder.cropName} order could not be fulfilled. A refund is pending.`,
            href: "/dashboard/user/orders",
            entityId: currentOrder._id.toString(),
          },
        ],
        session
      );
    });
  } finally {
    await session.endSession();
  }

  return Order.findById(order._id);
};

// Handle failed or cancelled payments.
const handleFailedPayment = async (
  tranId: string,
  status: "FAILED" | "CANCELLED"
) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const payment = await Payment.findOneAndUpdate(
        {
          tranId,
          status: "PENDING",
        },
        {
          status,
        },
        {
          returnDocument: "after",
          session,
        }
      );

      if (!payment) {
        // Repeated callbacks must not overwrite a completed payment.
        const existingPayment = await Payment.findOne({
          tranId,
        }).session(session);

        if (
          existingPayment &&
          ["FAILED", "CANCELLED", "VALID"].includes(
            existingPayment.status
          )
        ) {
          return;
        }

        throw new Error("Pending payment not found");
      }

      const failedOrder = await Order.findOneAndUpdate(
        {
          _id: payment.orderId,
          paymentStatus: "unpaid",
        },
        {
          orderStatus: "failed",
          paymentStatus: "failed",
        },
        { returnDocument: "after", session }
      );

      if (failedOrder) {
        const wasCancelled = status === "CANCELLED";

        await NotificationServices.createNotifications(
          [
            {
              recipientId: payment.buyerId,
              recipientRole: "user",
              type: wasCancelled ? "payment_cancelled" : "payment_failed",
              title: wasCancelled ? "Payment cancelled" : "Payment failed",
              message: wasCancelled
                ? `Payment for your ${failedOrder.cropName} order was cancelled.`
                : `Payment for your ${failedOrder.cropName} order failed. You can try again from your order history.`,
              href: "/dashboard/user/orders",
              entityId: failedOrder._id.toString(),
            },
          ],
          session
        );
      }
    });
  } finally {
    await session.endSession();
  }

  return Payment.findOne({ tranId });
};

// Admin: Get all payment transactions.
const getAllPayments = async () => {
  return Payment.find()
    .populate({
      path: "orderId",
      populate: {
        path: "batchId",
        populate: {
          path: "cropId",
        },
      },
    })
    .sort({ createdAt: -1 });
};

// Buyer: Get own payment transactions.
const getBuyerPayments = async (buyerId: string) => {
  return Payment.find({ buyerId })
    .populate({
      path: "orderId",
      populate: {
        path: "batchId",
        populate: {
          path: "cropId",
        },
      },
    })
    .sort({ createdAt: -1 });
};

export const PaymentServices = {
  initiatePayment,
  validatePayment,
  handleFailedPayment,
  getAllPayments,
  getBuyerPayments,
};
