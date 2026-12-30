import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/db.js";
import { connectAuthDB } from "./config/auth.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await Promise.all([
    connectDB(),
    connectAuthDB(),
  ]);

  app.listen(PORT, () => {
    console.log(`KrishiHaat server running on port ${PORT}`);
  });
};

startServer();