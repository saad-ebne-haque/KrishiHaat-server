
import { Router } from "express";
import { CropControllers } from "./crop.controller.js";
import {
  verifyToken,
  verifyAdmin,
} from "../../middlewares/jwt.middleware.js";

const router = Router();

// Public routes
router.get("/", CropControllers.getAllCrops);
router.get("/:id", CropControllers.getSingleCrop);

// Admin only
router.post(
  "/",
  verifyToken,
  verifyAdmin,
  CropControllers.createCrop
);

router.patch(
  "/:id",
  verifyToken,
  verifyAdmin,
  CropControllers.updateCrop
);

router.delete(
  "/:id",
  verifyToken,
  verifyAdmin,
  CropControllers.deleteCrop
);

export default router;
