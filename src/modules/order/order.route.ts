
import { Router } from "express";
import { OrderControllers } from "./order.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";

const router = Router();

// Buyer routes
router.post(
  "/",
  authMiddleware,
  roleMiddleware("user"),
  OrderControllers.createOrder
);

router.get(
  "/my-orders",
  authMiddleware,
  roleMiddleware("user"),
  OrderControllers.getBuyerOrders
);

// Operator: View buyers and their orders
router.get(
  "/operator/buyers",
  authMiddleware,
  roleMiddleware("operator"),
  OrderControllers.getOperatorBuyers
);

// Buyer: View single order
router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("user"),
  OrderControllers.getSingleOrder
);

export default router;
