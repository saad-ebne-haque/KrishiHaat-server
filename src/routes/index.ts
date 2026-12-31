
import { Router } from "express";
import cropRoutes from "../modules/crop/crop.route.js";
import batchRoutes from "../modules/batch/batch.route.js";

const router = Router();

router.use("/crops", cropRoutes);
router.use("/batches", batchRoutes);

router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat API is healthy!",
  });
});

export default router;
