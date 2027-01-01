import "dotenv/config";
import mongoose from "mongoose";

import Batch from "../src/modules/batch/batch.model.js";
import Crop from "../src/modules/crop/crop.model.js";

const testOverselling = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  let cropId: mongoose.Types.ObjectId | null = null;
  let batchId: mongoose.Types.ObjectId | null = null;

  try {
    const crop = await Crop.create({
      name: `Overselling Test ${Date.now()}`,
      category: "Test",
      description: "Temporary overselling concurrency test",
      image: "https://example.com/overselling-test.png",
      isActive: true,
      createdBy: "overselling-test",
    });

    cropId = crop._id;

    const batch = await Batch.create({
      cropId: crop._id,
      operatorId: "overselling-test",
      totalKg: 1,
      availableKg: 1,
      soldKg: 0,
      pricePerKg: 1,
      minOrderKg: 1,
      harvestDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
      location: "Temporary Test",
      description: "Temporary overselling concurrency test",
      status: "open",
      approvalStatus: "approved",
    });

    batchId = batch._id;

    const reservations = await Promise.all([
      Batch.findOneAndUpdate(
        {
          _id: batch._id,
          status: "open",
          approvalStatus: "approved",
          harvestDate: { $gt: new Date() },
          availableKg: { $gte: 1 },
        },
        {
          $inc: {
            availableKg: -1,
            soldKg: 1,
          },
        },
        { returnDocument: "after" }
      ).lean(),
      Batch.findOneAndUpdate(
        {
          _id: batch._id,
          status: "open",
          approvalStatus: "approved",
          harvestDate: { $gt: new Date() },
          availableKg: { $gte: 1 },
        },
        {
          $inc: {
            availableKg: -1,
            soldKg: 1,
          },
        },
        { returnDocument: "after" }
      ).lean(),
    ]);

    const successfulReservations = reservations.filter(
      (reservation) => reservation !== null
    ).length;

    const finalBatch = await Batch.findById(batch._id).lean();

    const result = {
      successfulReservations,
      losingReservations: 2 - successfulReservations,
      finalAvailableKg: finalBatch?.availableKg,
      finalSoldKg: finalBatch?.soldKg,
      passed:
        successfulReservations === 1 &&
        finalBatch?.availableKg === 0 &&
        finalBatch?.soldKg === 1,
    };

    console.log(JSON.stringify(result, null, 2));

    if (!result.passed) {
      throw new Error("Overselling concurrency test failed");
    }
  } finally {
    if (batchId) {
      await Batch.deleteOne({ _id: batchId });
    }

    if (cropId) {
      await Crop.deleteOne({ _id: cropId });
    }

    await mongoose.disconnect();
  }
};

testOverselling().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
