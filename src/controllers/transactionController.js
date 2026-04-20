import Transaction from "../models/Transaction.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createOne,
  getAll,
  getOne,
  updateOne,
  deleteOne,
} from "./factoryController.js";

export const createTransaction = asyncHandler(createOne(Transaction));
export const getTransactions = asyncHandler(
  getAll(Transaction, "enterpriseId"),
);
export const getTransactionById = asyncHandler(
  getOne(Transaction, "enterpriseId"),
);
export const updateTransaction = asyncHandler(updateOne(Transaction));
export const deleteTransaction = asyncHandler(deleteOne(Transaction));
