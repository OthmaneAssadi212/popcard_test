import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";

export const PURCHASE_QUEUE_NAME = "purchase-points";

export const purchaseQueue = new Queue(PURCHASE_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  },
});
