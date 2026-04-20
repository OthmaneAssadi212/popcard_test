import mongoose from "mongoose";

const { Schema } = mongoose;

const CategorySchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      lowercase: true,
    },
    rate: {
      type: Number,
      required: [true, "Category rate is required"],
      min: [1, "Category rate must be at least 1"],
    },
  },
  { _id: false }
);

const TierSchema = new Schema(
  {
    min: {
      type: Number,
      required: [true, "Tier min is required"],
      min: [0, "Tier min cannot be negative"],
    },
    max: {
      type: Number,
      required: [true, "Tier max is required"],
      min: [0, "Tier max cannot be negative"],
    },
    rate: {
      type: Number,
      required: [true, "Tier rate is required"],
      min: [1, "Tier rate must be at least 1"],
    },
  },
  { _id: false }
);

const EnterpriseSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Enterprise name is required"],
      trim: true,
    },
    loyaltyMode: {
      type: String,
      enum: {
        values: ["linear", "category", "tier"],
        message: "loyaltyMode must be linear, category, or tier",
      },
      required: [true, "loyaltyMode is required"],
    },
    linearRate: {
      type: Number,
      min: [1, "linearRate must be at least 1"],
    },
    categories: {
      type: [CategorySchema],
      default: [],
    },
    tiers: {
      type: [TierSchema],
      default: [],
    },
  },
  { timestamps: true }
);

EnterpriseSchema.pre("validate", function (next) {
  if (this.loyaltyMode === "linear") {
    if (!this.linearRate || this.linearRate <= 0) {
      return next(new Error("linearRate is required for linear loyalty mode"));
    }
  }

  if (this.loyaltyMode === "category") {
    if (!Array.isArray(this.categories) || this.categories.length === 0) {
      return next(new Error("categories are required for category loyalty mode"));
    }
  }

  if (this.loyaltyMode === "tier") {
    if (!Array.isArray(this.tiers) || this.tiers.length === 0) {
      return next(new Error("tiers are required for tier loyalty mode"));
    }

    for (const tier of this.tiers) {
      if (tier.min > tier.max) {
        return next(new Error("tier min cannot be greater than tier max"));
      }
    }
  }

  next();
});

export default mongoose.model("Enterprise", EnterpriseSchema);