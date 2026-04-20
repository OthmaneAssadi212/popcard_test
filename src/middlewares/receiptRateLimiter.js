import { rateLimit } from "express-rate-limit";

export const receiptRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many receipt extraction requests. Please try again later.",
      details: null,
    },
  },
});
