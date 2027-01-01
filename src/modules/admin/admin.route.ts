import { Router } from "express";
import { AdminControllers } from "./admin.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";

const router = Router();

// All admin routes require Admin authentication.
router.use(authMiddleware, roleMiddleware("admin"));

// Dashboard analytics
router.get("/stats", AdminControllers.getDashboardStats);

// User management
router.get("/users", AdminControllers.getAllUsers);

// Verify operator
router.patch("/users/:id/verify", AdminControllers.verifyOperator);

export default router;