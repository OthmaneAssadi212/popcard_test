import dotenv from "dotenv";
import mongoose from "mongoose";
import { Worker } from "bullmq";

import { redisConnection } from "../config/redis.js";
import { connectDB } from "../config/db.js";
import Client from "../models/Client.js";
import Transaction from "../models/Transaction.js";
import { PURCHASE_QUEUE_NAME } from "../queues/purchaseQueue.js";

dotenv.config();

await connectDB();

const worker = new Worker(
  PURCHASE_QUEUE_NAME,
  async (job) => {
    const { enterpriseId, clientId, amount, category, calculatedPoints } = job.data;

  const updatedClient = await Client.findOneAndUpdate(
    { clientId, enterpriseId },
    { $inc: { points: calculatedPoints } },
    { returnDocument: "after" },
  );

    if (!updatedClient) {
      throw new Error(`Client not found for clientId=${clientId} and enterpriseId=${enterpriseId}`);
    }

    const transaction = await Transaction.create({
      enterpriseId,
      clientId,
      amount,
      pointsEarned: calculatedPoints,
      category: category ?? null,
    });

    console.log(
      JSON.stringify({
        event: "PURCHASE_POINTS_PROCESSED",
        jobId: job.id,
        enterpriseId,
        clientId,
        amount,
        category: category ?? null,
        calculatedPoints,
        newBalance: updatedClient.points,
        transactionId: transaction._id,
      })
    );

    console.log(
      JSON.stringify({
        event: "NOTIFICATION_PLACEHOLDER",
        message: "Notification would be sent here",
        clientId,
      })
    );

    return {
      success: true,
      clientId,
      enterpriseId,
      newBalance: updatedClient.points,
      transactionId: transaction._id,
    };
  },
  {
    connection: redisConnection,
    concurrency: 5,
  }
);

worker.on("completed", (job, result) => {
  console.log(
    JSON.stringify({
      event: "JOB_COMPLETED",
      jobId: job.id,
      result,
    })
  );
});

worker.on("failed", (job, error) => {
  console.error(
    JSON.stringify({
      event: "JOB_FAILED",
      jobId: job?.id ?? null,
      error: error.message,
    })
  );
});

console.log("Purchase worker is running...");