import { GoogleGenAI } from "@google/genai";
import Batch from "../batch/batch.model.js";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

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

  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    contents: `
      User question: ${question}

      Currently available KrishiHaat batches:
      ${JSON.stringify(batchContext, null, 2)}
    `,
    config: {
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
    },
  });

  return (
    response.text ||
    "Sorry, I could not generate a response. Please try again."
  );
};

export const AIServices = {
  askKrishiHaatAI,
};