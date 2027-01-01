import { Router } from "express";
import { AIControllers } from "./ai.controller.js";
import { verifyToken } from "../../middlewares/jwt.middleware.js";

const router = Router();

// Authenticated users can access AI Assistant
router.post("/chat", verifyToken, AIControllers.askKrishiHaatAI);

export default router;