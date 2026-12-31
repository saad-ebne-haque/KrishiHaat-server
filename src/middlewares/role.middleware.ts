import { Request, Response, NextFunction } from "express";

const roleMiddleware = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user;

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "You are not authenticated!",
      });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission!",
      });
    }

    // Only verified operators can access operator-protected routes.
    if (user.role === "operator" && user.isVerified !== true) {
      return res.status(403).json({
        success: false,
        message: "Your operator account is not verified yet!",
      });
    }

    next();
  };
};

export default roleMiddleware;