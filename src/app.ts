import express from "express";
import cors from "cors";

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Health check route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat Server is running!",
  });
});

export default app;