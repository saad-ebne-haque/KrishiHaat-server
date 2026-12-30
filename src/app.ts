import express from "express";
import cors from "cors";

import apiRoutes from "./routes/index.js";
import notFound from "./middlewares/notFound.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "KrishiHaat Server is running!",
  });
});

app.use("/api/v1", apiRoutes);

app.use(notFound);
app.use(globalErrorHandler);

export default app;