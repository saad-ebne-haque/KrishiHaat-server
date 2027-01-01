import { NextFunction, Request, Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { client } from "../config/auth.js";

export type JwtRole = "user" | "operator" | "admin";

export interface JwtUser {
  id: string;
  email: string;
  role: JwtRole;
  isVerified: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

const getSecret = () => {
  const secret =
    process.env.JWT_SECRET ||
    process.env.BETTER_AUTH_SECRET;

  if (!secret) {
    throw new Error("JWT secret is not configured");
  }

  return new TextEncoder().encode(secret);
};

export const signAccessToken = async (user: {
  id: string;
  email: string;
  role?: string;
  isVerified?: boolean;
}) => {
  const role: JwtRole =
    user.role === "operator" || user.role === "admin"
      ? user.role
      : "user";

  return new SignJWT({
    email: user.email,
    role,
    isVerified: user.isVerified === true,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setIssuer(process.env.JWT_ISSUER || "krishihaat")
    .setAudience(process.env.JWT_AUDIENCE || "krishihaat-client")
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(getSecret());
};

const verifyAccessToken = async (authorization?: string) => {
  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      issuer: process.env.JWT_ISSUER || "krishihaat",
      audience: process.env.JWT_AUDIENCE || "krishihaat-client",
    });

    const id = typeof payload.sub === "string" ? payload.sub : "";
    const email = typeof payload.email === "string" ? payload.email : "";
    const role =
      payload.role === "operator" || payload.role === "admin"
        ? payload.role
        : "user";
    const isVerified = payload.isVerified === true;

    if (!id || !email) {
      return null;
    }

    return {
      id,
      email,
      role,
      isVerified,
    } satisfies JwtUser;
  } catch {
    return null;
  }
};

export const verifyToken = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const user = await verifyAccessToken(req.headers.authorization);

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  try {
    const userCollection = client.db().collection("user");
    let liveUser =
      ObjectId.isValid(user.id)
        ? await userCollection.findOne({
            _id: new ObjectId(user.id),
          })
        : null;

    if (!liveUser) {
      liveUser = await userCollection.findOne({
        email: user.email,
      });
    }

    if (!liveUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const role: JwtRole =
      liveUser.role === "operator" || liveUser.role === "admin"
        ? liveUser.role
        : "user";

    req.user = {
      id: liveUser._id.toString(),
      email:
        typeof liveUser.email === "string"
          ? liveUser.email
          : user.email,
      role,
      isVerified: liveUser.isVerified === true,
    };
    res.locals.user = req.user;
  } catch {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  next();
};

export const verifyUser = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  if (req.user.role !== "user") {
    return res.status(403).json({
      success: false,
      message: "Forbidden",
    });
  }

  next();
};

export const verifyOperator = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  if (req.user.role !== "operator") {
    return res.status(403).json({
      success: false,
      message: "Forbidden",
    });
  }

  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: "Operator account is not verified",
    });
  }

  next();
};

export const verifyAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Forbidden",
    });
  }

  next();
};
