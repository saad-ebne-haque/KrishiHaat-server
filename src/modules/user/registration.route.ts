
import { Router } from "express";
import { RegistrationControllers } from "./registration.controller.js";

const router = Router();

router.post("/register", RegistrationControllers.registerAccount);

export default router;
