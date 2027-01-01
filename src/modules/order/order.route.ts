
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

// Operator: View buyers and their orders
router.get(
  "/operator/buyers",
  verifyToken,
  verifyOperator,
  OrderControllers.getOperatorBuyers
);

// Buyer: View single order
router.get(
  "/:id",
  verifyToken,
  verifyUser,
  OrderControllers.getSingleOrder
);

export default router;
