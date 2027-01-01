
import { Request, Response } from "express";
import { ObjectId } from "mongodb";

import { auth, client } from "../../config/auth.js";
import sendResponse from "../../utils/sendResponse.js";

type RegistrationRole = "user" | "operator" | "admin";

const registerAccount = async (req: Request, res: Response) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      district,
      address,
      farmName,
    } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: RegistrationRole;
      phone?: string;
      district?: string;
      address?: string;
      farmName?: string;
    };

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof phone !== "string" ||
      typeof district !== "string" ||
      typeof address !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !phone.trim() ||
      !district.trim() ||
      !address.trim() ||
      !role
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message:
          "Name, email, password, phone, district, address and role are required",
      });
    }

    const safeRole: "user" | "operator" =
      role === "operator" ? "operator" : "user";

    if (
      password.length < 6 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password)
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message:
          "Password must be at least 6 characters and include uppercase and lowercase letters",
      });
    }

    if (safeRole === "operator" && (!farmName || !farmName.trim())) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Farm or group name is required for operator accounts",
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
          role: safeRole,
          isVerified: false,
          phone: phone.trim(),
          district: district.trim(),
          address: address.trim(),
          farmName:
            safeRole === "operator" ? farmName?.trim() : "",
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
        safeRole === "operator"
          ? "Operator account created. Please wait for admin verification."
          : "Account created successfully. Please log in.",
      data: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: safeRole,
        phone: phone.trim(),
        district: district.trim(),
        address: address.trim(),
        farmName: safeRole === "operator" ? farmName?.trim() : "",
        isVerified: false,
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
