import { AppError } from "../utils/AppError.js";

export const calculatePoints = ({ enterprise, amount, category }) => {
  if (!enterprise) {
    throw new AppError("Enterprise configuration is required");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Amount must be a positive number");
  }

  const calculators = {
    linear: () => calculateLinearPoints(enterprise, amount),
    category: () => calculateCategoryPoints(enterprise, amount, category),
    tier: () => calculateTierPoints(enterprise, amount),
  };

  const calculator = calculators[enterprise.loyaltyMode];

  if (!calculator) {
    throw new AppError("Unsupported loyalty mode");
  }

  return calculator();
};

const calculateLinearPoints = (enterprise, amount) => {
  if (!enterprise.linearRate || enterprise.linearRate <= 0) {
    throw new AppError("Invalid linear rate configuration");
  }

  return Math.floor(amount / enterprise.linearRate);
};

const calculateCategoryPoints = (enterprise, amount, category) => {
  const normalizedCategory = category?.trim().toLowerCase();

  if (!normalizedCategory) {
    throw new AppError("Category is required for category-based loyalty mode");
  }

  if (
    !Array.isArray(enterprise.categories) ||
    enterprise.categories.length === 0
  ) {
    throw new AppError("No categories configured for this enterprise");
  }

  const matchedCategory = enterprise.categories.find(
    (item) => item.name.toLowerCase() === normalizedCategory,
  );

  if (!matchedCategory) {
    throw new AppError("Category not found in enterprise configuration");
  }

  if (!matchedCategory.rate || matchedCategory.rate <= 0) {
    throw new AppError("Invalid category rate configuration");
  }

  return Math.floor(amount / matchedCategory.rate);
};

const calculateTierPoints = (enterprise, amount) => {
  if (!Array.isArray(enterprise.tiers) || enterprise.tiers.length === 0) {
    throw new AppError("No tiers configured for this enterprise");
  }

  const matchedTier = enterprise.tiers.find(
    (tier) => amount >= tier.min && amount <= tier.max,
  );

  if (!matchedTier) {
    throw new AppError("No matching tier found for this amount");
  }

  if (!matchedTier.rate || matchedTier.rate <= 0) {
    throw new AppError("Invalid tier rate configuration");
  }

  return Math.floor(amount / matchedTier.rate);
};
