
import { Router } from "express";
import { PaymentControllers } from "./payment.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";

const router = Router();

// Buyer: Initiate payment
router.post(
  "/initiate",
  authMiddleware,
  roleMiddleware("user"),
  PaymentControllers.initiatePayment
);

// SSLCommerz callbacks
router.post("/success", PaymentControllers.successPayment);
router.post("/fail", PaymentControllers.failedPayment);
router.post("/cancel", PaymentControllers.cancelledPayment);

export default router;
