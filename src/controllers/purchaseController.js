import Enterprise from "../models/Enterprise.js";
import Client from "../models/Client.js";
import { calculatePoints } from "../services/pointsCalculator.js";
import { purchaseQueue } from "../queues/purchaseQueue.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";

export const createPurchase = asyncHandler(async (req, res) => {
  const { enterpriseId, clientId, amount, category } = req.body;

  if (!enterpriseId) {
    throw new AppError("enterpriseId is required", 400, "VALIDATION_ERROR");
  }

  if (!clientId) {
    throw new AppError("clientId is required", 400, "VALIDATION_ERROR");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError(
      "amount must be a positive number",
      400,
      "VALIDATION_ERROR",
    );
  }

  const enterprise = await Enterprise.findById(enterpriseId);

  if (!enterprise) {
    throw new AppError("Enterprise not found", 404, "ENTERPRISE_NOT_FOUND");
  }

  if (enterprise.loyaltyMode === "category" && !category?.trim()) {
    throw new AppError(
      "category is required for category-based loyalty mode",
      400,
      "VALIDATION_ERROR",
    );
  }

  const client = await Client.findOne({ clientId, enterpriseId });

  if (!client) {
    throw new AppError(
      "Client not found for this enterprise",
      404,
      "CLIENT_NOT_FOUND",
    );
  }

  let points;
  try {
    points = calculatePoints({
      enterprise,
      amount,
      category,
    });
  } catch (error) {
    throw new AppError(error.message, 400, "POINTS_CALCULATION_ERROR");
  }

  const job = await purchaseQueue.add("process-purchase-points", {
    enterpriseId,
    clientId,
    amount,
    category: category ?? null,
    calculatedPoints: points,
  });

  return res.status(202).json({
    success: true,
    message: "Purchase received and queued for processing",
    data: {
      enterpriseId,
      clientId,
      amount,
      category: category ?? null,
      pointsEarned: points,
      jobId: job.id,
      status: "queued",
    },
  });
});
