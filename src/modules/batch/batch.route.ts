
import { Router } from "express";
import { BatchControllers } from "./batch.controller.js";
import {
  verifyToken,
  verifyAdmin,
  verifyOperator,
} from "../../middlewares/jwt.middleware.js";

const router = Router();

// Public routes
router.get("/", BatchControllers.getAllBatches);
router.get("/:id", BatchControllers.getSingleBatch);

// Admin: Get all batches
router.get(
  "/admin/all",
  verifyToken,
  verifyAdmin,
  BatchControllers.getAllBatchesForAdmin
);

// Verified operator routes
router.post(
  "/",
  verifyToken,
  verifyOperator,
  BatchControllers.createBatch
);

router.get(
  "/operator/my-batches",
  verifyToken,
  verifyOperator,
  BatchControllers.getOperatorBatches
);

router.get(
  "/operator/dashboard/stats",
  verifyToken,
  verifyOperator,
  BatchControllers.getOperatorDashboardStats
);

router.get(
  "/operator/my-batches/:id",
  verifyToken,
  verifyOperator,
  BatchControllers.getOperatorBatchDetails
);

router.patch(
  "/:id",
  verifyToken,
  verifyOperator,
  BatchControllers.updateBatch
);

router.patch(
  "/:id/status",
  verifyToken,
  verifyOperator,
  BatchControllers.updateBatchStatus
);

router.delete(
  "/:id",
  verifyToken,
  verifyOperator,
  BatchControllers.deleteBatch
);

export default router;
