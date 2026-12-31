
import { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { auth, client } from "../../config/auth.js";
import sendResponse from "../../utils/sendResponse.js";

type RegistrationRole = "user" | "operator" | "admin";

const registerAccount = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: RegistrationRole;
    };

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !role
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Name, email, password and role are required",
      });
    }

    if (!["user", "operator", "admin"].includes(role)) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid account role",
      });
    }

    if (password.length < 8) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Password must be at least 8 characters",
      });
    }

    if (
      role === "admin" &&
      process.env.NODE_ENV !== "development"
    ) {
      return sendResponse(res, {
        statusCode: 403,
        success: false,
        message: "Admin registration is disabled outside development",
      });
    }

    const result = await auth.api.signUpEmail({
      body: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      },
    });

    if (!result.user?.id) {
      throw new Error("Account registration failed");
    }

    if (!ObjectId.isValid(result.user.id)) {
      throw new Error("Invalid user ID");
    }

    const userCollection = client.db().collection("user");

    const updateResult = await userCollection.updateOne(
      {
        _id: new ObjectId(result.user.id),
      },
      {
        $set: {
          role,
          isVerified: role === "operator" ? false : role === "admin",
        },
      }
    );

    if (updateResult.matchedCount !== 1) {
      throw new Error("Could not assign account role");
    }

    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message:
        role === "operator"
          ? "Operator account created. Please wait for admin verification."
          : "Account created successfully. Please log in.",
      data: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role,
        isVerified: role === "admin",
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Account registration failed",
    });
  }
};

export const RegistrationControllers = {
  registerAccount,
};
