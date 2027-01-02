import { Router } from "express";
import { AIControllers } from "./ai.controller.js";
import { verifyToken } from "../../middlewares/jwt.middleware.js";

const router = Router();

router.use(verifyToken);
router.get("/history", AIControllers.getConversationHistory);
router.get("/history/:id", AIControllers.getConversation);
router.post("/chat", AIControllers.askKrishiHaatAI);

export default router;