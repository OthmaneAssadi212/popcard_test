import mongoose from "mongoose";

const { Schema } = mongoose;

const ClientSchema = new Schema(
  {
    clientId: {
      type: String,
      required: [true, "clientId is required"],
      trim: true,
    },
    enterpriseId: {
      type: Schema.Types.ObjectId,
      ref: "Enterprise",
      required: [true, "enterpriseId is required"],
    },
    points: {
      type: Number,
      default: 0,
      min: [0, "points cannot be negative"],
    },
  },
  { timestamps: true },
);

ClientSchema.index({ enterpriseId: 1, clientId: 1 }, { unique: true });

export default mongoose.model("Client", ClientSchema);
