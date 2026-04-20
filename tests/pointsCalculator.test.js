import test from "node:test";
import assert from "node:assert/strict";

import { calculatePoints } from "../src/services/pointsCalculator.js";
import { AppError } from "../src/utils/AppError.js";


test("calculatePoints returns floored linear points", () => {
  const points = calculatePoints({
    enterprise: {
      loyaltyMode: "linear",
      linearRate: 10,
    },
    amount: 99,
  });

  assert.equal(points, 9);
});

test("calculatePoints rejects missing enterprise configuration", () => {
  assert.throws(
    () => calculatePoints({ enterprise: null, amount: 100 }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "Enterprise configuration is required");
      return true;
    },
  );
});

test("calculatePoints rejects non-positive or invalid amounts", () => {
  for (const amount of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () =>
        calculatePoints({
          enterprise: { loyaltyMode: "linear", linearRate: 10 },
          amount,
        }),
      (error) => {
        assert.ok(error instanceof AppError);
        assert.equal(error.message, "Amount must be a positive number");
        return true;
      },
    );
  }
});

test("calculatePoints rejects unsupported loyalty modes", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: { loyaltyMode: "unknown" },
        amount: 100,
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "Unsupported loyalty mode");
      return true;
    },
  );
});

test("calculatePoints rejects invalid linear rate configuration", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: { loyaltyMode: "linear", linearRate: 0 },
        amount: 100,
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "Invalid linear rate configuration");
      return true;
    },
  );
});

test("calculatePoints trims and lowercases category names before matching", () => {
  const points = calculatePoints({
    enterprise: {
      loyaltyMode: "category",
      categories: [
        { name: "food", rate: 5 },
        { name: "electronics", rate: 20 },
      ],
    },
    amount: 47,
    category: "  FOOD  ",
  });

  assert.equal(points, 9);
});

test("calculatePoints rejects missing category for category mode", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: {
          loyaltyMode: "category",
          categories: [{ name: "food", rate: 5 }],
        },
        amount: 100,
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(
        error.message,
        "Category is required for category-based loyalty mode",
      );
      return true;
    },
  );
});

test("calculatePoints rejects enterprises with no configured categories", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: {
          loyaltyMode: "category",
          categories: [],
        },
        amount: 100,
        category: "food",
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "No categories configured for this enterprise");
      return true;
    },
  );
});

test("calculatePoints rejects unknown categories", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: {
          loyaltyMode: "category",
          categories: [{ name: "food", rate: 5 }],
        },
        amount: 100,
        category: "fashion",
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "Category not found in enterprise configuration");
      return true;
    },
  );
});

test("calculatePoints rejects invalid category rate configuration", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: {
          loyaltyMode: "category",
          categories: [{ name: "food", rate: 0 }],
        },
        amount: 100,
        category: "food",
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "Invalid category rate configuration");
      return true;
    },
  );
});

test("calculatePoints selects the matching tier and floors the result", () => {
  const points = calculatePoints({
    enterprise: {
      loyaltyMode: "tier",
      tiers: [
        { min: 0, max: 100, rate: 10 },
        { min: 101, max: 500, rate: 8 },
        { min: 501, max: 999999999, rate: 5 },
      ],
    },
    amount: 499,
  });

  assert.equal(points, 62);
});

test("calculatePoints includes both tier boundaries in the match", () => {
  const enterprise = {
    loyaltyMode: "tier",
    tiers: [
      { min: 0, max: 100, rate: 10 },
      { min: 101, max: 500, rate: 8 },
    ],
  };

  assert.equal(calculatePoints({ enterprise, amount: 100 }), 10);
  assert.equal(calculatePoints({ enterprise, amount: 101 }), 12);
});

test("calculatePoints rejects enterprises with no configured tiers", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: {
          loyaltyMode: "tier",
          tiers: [],
        },
        amount: 100,
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "No tiers configured for this enterprise");
      return true;
    },
  );
});

test("calculatePoints rejects amounts that do not match any tier", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: {
          loyaltyMode: "tier",
          tiers: [{ min: 0, max: 100, rate: 10 }],
        },
        amount: 101,
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "No matching tier found for this amount");
      return true;
    },
  );
});

test("calculatePoints rejects invalid tier rate configuration", () => {
  assert.throws(
    () =>
      calculatePoints({
        enterprise: {
          loyaltyMode: "tier",
          tiers: [{ min: 0, max: 100, rate: 0 }],
        },
        amount: 100,
      }),
    (error) => {
      assert.ok(error instanceof AppError);
      assert.equal(error.message, "Invalid tier rate configuration");
      return true;
    },
  );
});
