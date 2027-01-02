import { NextFunction, Request, Response } from "express";
import sendResponse from "../../utils/sendResponse.js";

const supportedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

interface ImgBBResponse {
  success?: boolean;
  data?: {
    url?: string;
  };
  error?: {
    message?: string;
  };
}

const uploadImage = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Choose an image file to upload.",
      });
    }

    const imageType = req.header("x-image-type")?.toLowerCase();
    if (!imageType || !supportedImageTypes.has(imageType)) {
      return sendResponse(res, {
        statusCode: 415,
        success: false,
        message: "Upload a JPG, PNG, WEBP, or GIF image.",
      });
    }

    const apiKey = process.env.IMGBB_API_KEY?.trim();
    if (!apiKey) {
      return sendResponse(res, {
        statusCode: 503,
        success: false,
        message: "Image uploads are not configured. Set IMGBB_API_KEY on the server.",
      });
    }

    const imageForm = new FormData();
    imageForm.append("image", req.body.toString("base64"));

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: imageForm,
        signal: AbortSignal.timeout(20_000),
      }
    );
    const result = (await response.json()) as ImgBBResponse;

    if (!response.ok || result.success !== true || !result.data?.url) {
      console.error("ImgBB image upload failed.", {
        status: response.status,
        message: result.error?.message || "Image host returned an invalid response.",
      });

      return sendResponse(res, {
        statusCode: 502,
        success: false,
        message: "Image upload failed. Check the ImgBB API key and try again.",
      });
    }

    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Image uploaded successfully.",
      data: { url: result.data.url },
    });
  } catch (error) {
    next(error);
  }
};

export const UploadControllers = { uploadImage };
