import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AIServices } from "./ai.service.js";
import sendResponse from "../../utils/sendResponse.js";

const getConversationHistory = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await AIServices.getConversationHistory(
      res.locals.user.id
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Conversation history retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getConversation = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const conversationId = req.params.id;

    if (
      typeof conversationId !== "string" ||
      !mongoose.Types.ObjectId.isValid(conversationId)
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const result = await AIServices.getConversation(
      res.locals.user.id,
      conversationId
    );

    if (!result) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "Conversation not found",
      });
    }

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Conversation retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const askKrishiHaatAI = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { question } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim()
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Please provide a valid question",
      });
    }

    if (question.trim().length > 1000) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Question cannot exceed 1000 characters",
      });
    }

    const conversationId = req.body?.conversationId;

    if (
      conversationId !== undefined &&
      conversationId !== null &&
      (typeof conversationId !== "string" ||
        !mongoose.Types.ObjectId.isValid(conversationId))
    ) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const result = await AIServices.askKrishiHaatAI(
      res.locals.user.id,
      question.trim(),
      typeof conversationId === "string" ? conversationId : undefined
    );

    if (!result) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "Conversation not found",
      });
    }

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "AI response generated successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const AIControllers = {
  getConversationHistory,
  getConversation,
  askKrishiHaatAI,
};