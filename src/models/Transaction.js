import mongoose from "mongoose";

const { Schema } = mongoose;

const TransactionSchema = new Schema(
  {
    enterpriseId: {
      type: Schema.Types.ObjectId,
      ref: "Enterprise",
      required: [true, "enterpriseId is required"],
    },
    clientId: {
      type: String,
      required: [true, "clientId is required"],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, "amount is required"],
      min: [0, "amount cannot be negative"],
    },
    pointsEarned: {
      type: Number,
      required: [true, "pointsEarned is required"],
      min: [0, "pointsEarned cannot be negative"],
    },
    category: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", TransactionSchema);