
import { Router } from "express";
import { BatchControllers } from "./batch.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";

const router = Router();

// Public routes
router.get("/", BatchControllers.getAllBatches);
router.get("/:id", BatchControllers.getSingleBatch);

// Admin: Get all batches
router.get(
  "/admin/all",
  authMiddleware,
  roleMiddleware("admin"),
  BatchControllers.getAllBatchesForAdmin
);

// Verified operator routes
router.post(
  "/",
  authMiddleware,
  roleMiddleware("operator"),
  BatchControllers.createBatch
);

router.get(
  "/operator/my-batches",
  authMiddleware,
  roleMiddleware("operator"),
  BatchControllers.getOperatorBatches
);

router.get(
  "/operator/my-batches/:id",
  authMiddleware,
  roleMiddleware("operator"),
  BatchControllers.getOperatorBatchDetails
);

router.patch(
  "/:id",
  authMiddleware,
  roleMiddleware("operator"),
  BatchControllers.updateBatch
);

router.patch(
  "/:id/status",
  authMiddleware,
  roleMiddleware("operator"),
  BatchControllers.updateBatchStatus
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("operator"),
  BatchControllers.deleteBatch
);

export default router;
