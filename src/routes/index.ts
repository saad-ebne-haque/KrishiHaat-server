
import { Router } from "express";
import cropRoutes from "../modules/crop/crop.route.js";
import batchRoutes from "../modules/batch/batch.route.js";
import orderRoutes from "../modules/order/order.route.js";
import paymentRoutes from "../modules/payment/payment.route.js";
import userRoutes from "../modules/user/user.route.js";

const router = Router();

router.use("/crops", cropRoutes);
router.use("/batches", batchRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/users", userRoutes);

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat API is healthy!",
  });
});

export default router;
