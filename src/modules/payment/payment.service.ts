
import axios from "axios";
import mongoose from "mongoose";
import Order from "../order/order.model.js";
import Batch from "../batch/batch.model.js";
import Payment from "./payment.model.js";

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

  if (
    order.orderStatus !== "pending" ||
    order.paymentStatus !== "unpaid"
  ) {
    throw new Error("This order cannot be paid");
  }

  const existingPayment = await Payment.findOne({
    orderId: order._id,
    status: "PENDING",
  });

  if (existingPayment) {
    throw new Error("A payment is already pending for this order");
  }

  const payment = await Payment.create({
    orderId: order._id,
    buyerId,
    tranId: order.tranId,
    amount: order.totalAmount,
    currency: "BDT",
    status: "PENDING",
  });

  const paymentData = {
    store_id: process.env.STORE_ID,
    store_passwd: process.env.STORE_PASSWORD,
    total_amount: order.totalAmount,
    currency: "BDT",
    tran_id: order.tranId,

    success_url: `${process.env.BETTER_AUTH_URL}/api/v1/payments/success`,
    fail_url: `${process.env.BETTER_AUTH_URL}/api/v1/payments/fail`,
    cancel_url: `${process.env.BETTER_AUTH_URL}/api/v1/payments/cancel`,
    ipn_url: `${process.env.BETTER_AUTH_URL}/api/v1/payments/ipn`,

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

  try {
    const response = await axios.post(
      `${process.env.SSL_PAYMENT_URL}/gwprocess/v4/api.php`,
      new URLSearchParams(
        Object.entries(paymentData).map(([key, value]) => [
          key,
          String(value),
        ])
      ),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    if (
      response.data.status !== "SUCCESS" ||
      !response.data.GatewayPageURL
    ) {
      await Payment.findByIdAndUpdate(payment._id, {
        status: "FAILED",
      });

      throw new Error("Payment initialization failed");
    }

    return {
      paymentUrl: response.data.GatewayPageURL,
      paymentId: payment._id,
      tranId: order.tranId,
    };
  } catch (error) {
    await Payment.findByIdAndUpdate(payment._id, {
      status: "FAILED",
    });

    throw error;
  }
};

const validatePayment = async (payload: Record<string, any>) => {
  const { tran_id, val_id, status } = payload;

  const order = await Order.findOne({ tranId: tran_id });

  if (!order) {
    throw new Error("Order not found");
  }

  const payment = await Payment.findOne({ tranId: tran_id });

  if (!payment) {
    throw new Error("Payment record not found");
  }

  if (order.paymentStatus === "paid") {
    return order;
  }

  if (status !== "VALID" || !val_id) {
    throw new Error("Invalid payment response");
  }

  const validationResponse = await axios.get(
    process.env.SSL_VALIDATION_URL!,
    {
      params: {
        val_id,
        store_id: process.env.STORE_ID,
        store_passwd: process.env.STORE_PASSWORD,
        format: "json",
      },
    }
  );

  const validation = validationResponse.data;

  if (
    validation.status !== "VALID" &&
    validation.status !== "VALIDATED"
  ) {
    throw new Error("Payment validation failed");
  }

  if (
    validation.tran_id !== order.tranId ||
    Number(validation.amount) !== order.totalAmount ||
    validation.currency !== "BDT"
  ) {
    throw new Error("Payment information mismatch");
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const updatedPayment = await Payment.findOneAndUpdate(
        {
          tranId: tran_id,
          status: "PENDING",
        },
        {
          status: "VALID",
          valId: val_id,
          bankTranId: validation.bank_tran_id,
          cardType: validation.card_type,
          paymentGatewayData: validation,
        },
        { new: true, session }
      );

      if (!updatedPayment) {
        const alreadyPaid = await Order.findOne({
          tranId: tran_id,
          paymentStatus: "paid",
        }).session(session);

        if (alreadyPaid) return;

        throw new Error("Payment has already been processed");
      }

      const updatedBatch = await Batch.findOneAndUpdate(
        {
          _id: order.batchId,
          status: "open",
          harvestDate: { $gt: new Date() },
          availableKg: { $gte: order.quantityKg },
        },
        {
          $inc: {
            availableKg: -order.quantityKg,
            soldKg: order.quantityKg,
          },
        },
        { new: true, session }
      );

      if (!updatedBatch) {
        throw new Error("Batch stock is no longer available");
      }

      await Order.findByIdAndUpdate(
        order._id,
        {
          orderStatus: "confirmed",
          paymentStatus: "paid",
        },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return Order.findById(order._id);
};

const handleFailedPayment = async (
  tranId: string,
  status: "FAILED" | "CANCELLED"
) => {
  const payment = await Payment.findOneAndUpdate(
    { tranId, status: "PENDING" },
    { status },
    { new: true }
  );

  if (!payment) {
    throw new Error("Pending payment not found");
  }

  await Order.findOneAndUpdate(
    {
      tranId,
      paymentStatus: "unpaid",
    },
    {
      orderStatus: "failed",
      paymentStatus: "failed",
    }
  );

  return payment;
};

export const PaymentServices = {
  initiatePayment,
  validatePayment,
  handleFailedPayment,
};
