
import { Router } from "express";
import { OrderControllers } from "./order.controller.js";
import {
  verifyToken,
  verifyOperator,
  verifyUser,
} from "../../middlewares/jwt.middleware.js";

const router = Router();

// Buyer routes
router.post(
  "/",
  verifyToken,
  verifyUser,
  OrderControllers.createOrder
);

router.get(
  "/my-orders",
  verifyToken,
  verifyUser,
  OrderControllers.getBuyerOrders
);

router.get(
  "/dashboard/stats",
  verifyToken,
  verifyUser,
  OrderControllers.getBuyerDashboardStats
);

// Operator: View buyers and their orders
router.get(
  "/operator/buyers",
  verifyToken,
  verifyOperator,
  OrderControllers.getOperatorBuyers
);

router.get(
  "/operator/batch/:id",
  verifyToken,
  verifyOperator,
  OrderControllers.getOperatorBatchOrders
);

// Buyer: View single order
router.get(
  "/:id",
  verifyToken,
  verifyUser,
  OrderControllers.getSingleOrder
);

export default router;
