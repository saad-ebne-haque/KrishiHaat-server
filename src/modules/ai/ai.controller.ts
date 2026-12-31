import { Request, Response, NextFunction } from "express";
import { AIServices } from "./ai.service.js";
import sendResponse from "../../utils/sendResponse.js";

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

    const result = await AIServices.askKrishiHaatAI(
      question.trim()
    );

    return sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "AI response generated successfully",
      data: {
        answer: result,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const AIControllers = {
  askKrishiHaatAI,
};