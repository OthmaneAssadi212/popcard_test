import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { uploadReceipt } from "../middlewares/uploadReceiptMiddleware.js";
import { extractReceipt } from "../controllers/receiptController.js";
import { receiptRateLimiter } from "../middlewares/receiptRateLimiter.js";

const router = express.Router();

router.post(
  "/extract",
  protect,
  receiptRateLimiter,
  uploadReceipt.single("receipt"),
  extractReceipt
);

export default router;