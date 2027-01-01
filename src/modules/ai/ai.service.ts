
import { GoogleGenAI } from "@google/genai";
import Batch from "../batch/batch.model.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const askKrishiHaatAI = async (question: string) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured");
  }

  // Get currently available harvest batches
  const batches = await Batch.find({
    status: "open",
    availableKg: { $gt: 0 },
    harvestDate: { $gt: new Date() },
  })
    .populate("cropId", "name category")
    .limit(8);

  const batchContext = batches.map((batch) => {
    const crop = batch.cropId as unknown as {
      name: string;
      category: string;
    };

    return {
      crop: crop.name,
      category: crop.category,
      availableKg: batch.availableKg,
      pricePerKg: batch.pricePerKg,
      minimumOrderKg: batch.minOrderKg,
      harvestDate: batch.harvestDate,
      location: batch.location,
    };
  });

  const contents = `
    User question: ${question}

    Currently available KrishiHaat batches:
    ${JSON.stringify(batchContext, null, 2)}
  `;

  const config = {
    systemInstruction: `
      You are KrishiHaat AI Assistant.

      KrishiHaat is a farm-to-home harvest pre-order platform
      in Bangladesh.

      Your responsibilities:
      1. Answer questions about agriculture, farming, crops,
         harvesting, and food storage.
      2. Help users understand KrishiHaat services and ordering.
      3. Answer questions about available batches using the
         provided batch information.
      4. Never invent crop availability, prices, or harvest dates.
      5. If information is unavailable, clearly say so.
      6. Do not claim to place orders or process payments.
      7. Reply in the same language as the user's question.
      8. Keep answers simple, helpful, and concise.
    `,
    temperature: 0.5,
    maxOutputTokens: 700,
  };

  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
        contents,
        config,
      });

      return (
        response.text ||
        "Sorry, I could not generate a response. Please try again."
      );
    } catch (error: unknown) {
      const apiError = error as {
        status?: number;
        code?: number | string;
        message?: string;
      };

      const status = Number(apiError.status || apiError.code);

      const isRetryable =
        [429, 500, 502, 503, 504].includes(status) ||
        apiError.message?.includes("UNAVAILABLE") ||
        apiError.message?.includes("high demand");

      if (!isRetryable || attempt === maxAttempts) {
        console.error("Gemini API Error:", apiError.message);

        throw new Error(
          isRetryable
            ? "AI assistant is temporarily busy. Please try again in a moment."
            : "Unable to generate an AI response. Please try again."
        );
      }

      // Wait before retrying: 2 seconds, then 4 seconds
      const delay = attempt * 2000;

      console.log(
        `Gemini API retry ${attempt}/${maxAttempts} after ${delay}ms`
      );

      await sleep(delay);
    }
  }

  throw new Error("AI assistant is temporarily unavailable.");
};

export const AIServices = {
  askKrishiHaatAI,
};
