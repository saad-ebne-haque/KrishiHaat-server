import { Router } from "express";
import { CropControllers } from "./crop.controller.js";

const router = Router();

router.post("/", CropControllers.createCrop);
router.get("/", CropControllers.getAllCrops);
router.get("/:id", CropControllers.getSingleCrop);
router.patch("/:id", CropControllers.updateCrop);

export default router;