import { Router } from "express";
import { verifyToken } from "../../middlewares/jwt.middleware.js";
import { NotificationControllers } from "./notification.controller.js";

const router = Router();

router.use(verifyToken);
router.get("/", NotificationControllers.getMyNotifications);
router.patch("/read-all", NotificationControllers.markAllAsRead);
router.patch("/:id/read", NotificationControllers.markAsRead);

export default router;
