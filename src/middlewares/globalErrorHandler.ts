import { Request, Response, NextFunction } from "express";

const globalErrorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error("Global Error:", error);

  res.status(500).json({
    success: false,
    message: error.message || "Internal Server Error",
    path: req.originalUrl,
  });
};

export default globalErrorHandler;
