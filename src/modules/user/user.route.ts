
import { Router } from "express";
import { UserControllers } from "./user.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";

const router = Router();

// All routes require Admin authentication.
router.use(authMiddleware, roleMiddleware("admin"));

// Get all users
router.get("/", UserControllers.getAllUsers);

// Change user role
router.patch("/:id/role", UserControllers.updateUserRole);

// Verify or revoke operator verification
router.patch("/:id/verify", UserControllers.verifyOperator);

export default router;
