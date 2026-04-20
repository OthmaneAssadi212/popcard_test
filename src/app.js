import express from "express";
import { notFound } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import routes from "./routes/index.js";
import { protect } from "./middlewares/authMiddleware.js";

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.send("API is running...");
});

app.use("/api", protect, routes);

app.use(notFound);
app.use(errorHandler);
export default app;
