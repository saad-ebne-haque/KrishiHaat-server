import express, { NextFunction, Request, Response, Router } from "express";
import { verifyToken } from "../../middlewares/jwt.middleware.js";
import { UploadControllers } from "./upload.controller.js";

const router = Router();
const parseImage = express.raw({
  type: "application/octet-stream",
  limit: "5mb",
});

const parseImageRequest = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  parseImage(req, res, (error?: unknown) => {
    if (!error) return next();

    const statusCode =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : undefined;

    if (statusCode === 413) {
      return res.status(413).json({
        success: false,
        message: "Image must be 5 MB or smaller.",
      });
    }

    return next(error);
  });
};

router.post(
  "/image",
  verifyToken,
  parseImageRequest,
  UploadControllers.uploadImage
);

export default router;
