
import { Request, Response, NextFunction } from "express";
import { PaymentServices } from "./payment.service.js";
import sendResponse from "../../utils/sendResponse.js";

const initiatePayment = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Order ID is required",
      });
    }

    const result = await PaymentServices.initiatePayment(
      orderId,
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Payment initialized successfully",
      data: result,
    });
  } catch (error) {
    console.error("Payment initialization error:", error);

    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Payment initialization failed",
    });
  }
};

// SSLCommerz success callback
const successPayment = async (req: Request, res: Response) => {
  try {
    const result = await PaymentServices.validatePayment(req.body);

    if (
      !result ||
      result.orderStatus !== "confirmed" ||
      result.paymentStatus !== "paid"
    ) {
      return res.redirect(`${process.env.CLIENT_URL}/payment/fail`);
    }

    return res.redirect(
      `${process.env.CLIENT_URL}/payment/success?orderId=${result._id}`
    );
  } catch (error) {
    console.error("Payment success error:", error);

    return res.redirect(`${process.env.CLIENT_URL}/payment/fail`);
  }
};

// SSLCommerz failed callback
const failedPayment = async (req: Request, res: Response) => {
  try {
    const { tran_id } = req.body;

    if (tran_id) {
      await PaymentServices.handleFailedPayment(tran_id, "FAILED");
    }
  } catch (error) {
    console.error("Payment failed callback error:", error);
  }

  return res.redirect(`${process.env.CLIENT_URL}/payment/fail`);
};

// SSLCommerz cancelled callback
const cancelledPayment = async (req: Request, res: Response) => {
  try {
    const { tran_id } = req.body;

    if (tran_id) {
      await PaymentServices.handleFailedPayment(tran_id, "CANCELLED");
    }
  } catch (error) {
    console.error("Payment cancel callback error:", error);
  }

  return res.redirect(`${process.env.CLIENT_URL}/payment/cancel`);
};

// SSLCommerz IPN callback
const ipnPayment = async (req: Request, res: Response) => {
  try {
    const { tran_id, status } = req.body;

    if (!tran_id || typeof tran_id !== "string") {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid transaction ID",
      });
    }

    if (status === "VALID") {
      await PaymentServices.validatePayment(req.body);
    } else if (status === "FAILED" || status === "CANCELLED") {
      await PaymentServices.handleFailedPayment(tran_id, status);
    }

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "IPN notification processed successfully",
    });
  } catch (error) {
    console.error("IPN Error:", error);

    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "IPN processing failed",
    });
  }
};

// Admin: Get all payment transactions
const getAllPayments = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await PaymentServices.getAllPayments();

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Payment transactions retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Buyer: Get own payment transactions
const getBuyerPayments = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await PaymentServices.getBuyerPayments(
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Payment history retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const PaymentControllers = {
  initiatePayment,
  successPayment,
  failedPayment,
  cancelledPayment,
  ipnPayment,
  getAllPayments,
  getBuyerPayments,
};
