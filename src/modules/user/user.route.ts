
import { Router } from "express";
import { UserControllers } from "./user.controller.js";
import authMiddleware from "../../middlewares/auth.middleware.js";
import roleMiddleware from "../../middlewares/role.middleware.js";

const router = Router();

// Admin only: Get all registered users
router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  UserControllers.getAllUsers
);

export default router;
