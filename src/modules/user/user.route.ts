
import { Router } from "express";
import { UserControllers } from "./user.controller.js";
import {
  verifyToken,
  verifyAdmin,
} from "../../middlewares/jwt.middleware.js";

const router = Router();

// Self profile update: all authenticated roles
router.patch(
  "/profile",
  verifyToken,
  UserControllers.updateProfile
);

// All routes require Admin authentication.
router.use(verifyToken, verifyAdmin);

// Get all users
router.get("/", UserControllers.getAllUsers);

// Change user role
router.patch("/:id/role", UserControllers.updateUserRole);

// Verify or revoke operator verification
router.patch("/:id/verify", UserControllers.verifyOperator);

export default router;
