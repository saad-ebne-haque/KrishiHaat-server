
import { Router } from "express";
import { PaymentControllers } from "./payment.controller.js";
import {
  verifyToken,
  verifyAdmin,
  verifyUser,
} from "../../middlewares/jwt.middleware.js";

const router = Router();

// Buyer: Initiate payment
router.post(
  "/initiate",
  verifyToken,
  verifyUser,
  PaymentControllers.initiatePayment
);

// SSLCommerz callbacks
router.post("/success", PaymentControllers.successPayment);
router.post("/fail", PaymentControllers.failedPayment);
router.post("/cancel", PaymentControllers.cancelledPayment);
router.post("/ipn", PaymentControllers.ipnPayment);

// Buyer: Own payment history
router.get(
  "/my-payments",
  verifyToken,
  verifyUser,
  PaymentControllers.getBuyerPayments
);

// Admin: All transactions
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  PaymentControllers.getAllPayments
);

export default router;
