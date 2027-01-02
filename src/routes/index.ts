
import { Router } from "express";
import cropRoutes from "../modules/crop/crop.route.js";
import batchRoutes from "../modules/batch/batch.route.js";
import orderRoutes from "../modules/order/order.route.js";
import paymentRoutes from "../modules/payment/payment.route.js";
import userRoutes from "../modules/user/user.route.js";
import adminRoutes from "../modules/admin/admin.route.js";
import aiRoutes from "../modules/ai/ai.route.js";
import uploadRoutes from "../modules/upload/upload.route.js";
import registrationRoutes from "../modules/user/registration.route.js";
import notificationRoutes from "../modules/notification/notification.route.js";
import authMiddleware from "../middlewares/auth.middleware.js";
import {
  signAccessToken,
} from "../middlewares/jwt.middleware.js";
import sendResponse from "../utils/sendResponse.js";


const router = Router();

router.use("/crops", cropRoutes);
router.use("/batches", batchRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/users", userRoutes);
router.use("/admin", adminRoutes);
router.use("/ai", aiRoutes);
router.use("/uploads", uploadRoutes);
router.use("/registration", registrationRoutes);
router.use("/notifications", notificationRoutes);

router.get(
  "/auth/token",
  authMiddleware,
  async (req, res, next) => {
    try {
      const user = res.locals.user;
      const token = await signAccessToken({
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      });

      return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Access token generated successfully",
        data: { token },
      });
    } catch (error) {
      next(error);
    }
  }
);

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat API is healthy!",
  });
});

export default router;
