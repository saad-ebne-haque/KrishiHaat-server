import { Router } from "express";
import { AIControllers } from "./ai.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";

const router = Router();

// Authenticated users can access AI Assistant
router.post("/chat", authMiddleware, AIControllers.askKrishiHaatAI);

export default router;