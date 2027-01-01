
import { Router } from "express";
import { CropControllers } from "./crop.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";

const router = Router();

// Public routes
router.get("/", CropControllers.getAllCrops);
router.get("/:id", CropControllers.getSingleCrop);

// Admin only
router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  CropControllers.createCrop
);

router.patch(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  CropControllers.updateCrop
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  CropControllers.deleteCrop
);

export default router;
