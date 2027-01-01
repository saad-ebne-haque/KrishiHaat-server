
import { Request, Response, NextFunction } from "express";
import { PaymentServices } from "./payment.service.js";
import sendResponse from "../../utils/sendResponse.js";

const getClientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");

// Initiate payment
const initiatePayment = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.body;

    if (typeof orderId !== "string" || !orderId.trim()) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Valid order ID is required",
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

    if (!result) {
      return res.redirect(`${getClientUrl()}/payment/fail`);
    }

    if (
      result.paymentStatus === "paid" &&
      result.orderStatus === "confirmed"
    ) {
      return res.redirect(
        `${getClientUrl()}/payment/success?orderId=${encodeURIComponent(String(result._id))}`
      );
    }

    if (result.paymentStatus === "refund_pending") {
      return res.redirect(
        `${getClientUrl()}/payment/success?status=refund_pending&reason=sold_out&orderId=${encodeURIComponent(String(result._id))}`
      );
    }

    return res.redirect(`${getClientUrl()}/payment/fail`);
  } catch (error) {
    console.error("Payment success error:", error);
    return res.redirect(`${getClientUrl()}/payment/fail`);
  }
};

// SSLCommerz failed callback
const failedPayment = async (req: Request, res: Response) => {
  try {
    const { tran_id } = req.body;

    if (typeof tran_id === "string" && tran_id.trim()) {
      await PaymentServices.handleFailedPayment(tran_id, "FAILED");
    }
  } catch (error) {
    console.error("Payment failed callback error:", error);
  }

  return res.redirect(`${getClientUrl()}/payment/fail`);
};

// SSLCommerz cancelled callback
const cancelledPayment = async (req: Request, res: Response) => {
  try {
    const { tran_id } = req.body;

    if (typeof tran_id === "string" && tran_id.trim()) {
      await PaymentServices.handleFailedPayment(tran_id, "CANCELLED");
    }
  } catch (error) {
    console.error("Payment cancel callback error:", error);
  }

  return res.redirect(`${getClientUrl()}/payment/cancel`);
};

// SSLCommerz IPN callback
const ipnPayment = async (req: Request, res: Response) => {
  try {
    const { tran_id, status } = req.body;

    if (typeof tran_id !== "string" || !tran_id.trim()) {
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
    } else {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Unsupported payment status",
      });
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
