import Enterprise from "../models/Enterprise.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createOne,
  getAll,
  getOne,
  updateOne,
  deleteOne,
} from "./factoryController.js";

export const createEnterprise = asyncHandler(createOne(Enterprise));
export const getEnterprises = asyncHandler(getAll(Enterprise));
export const getEnterpriseById = asyncHandler(getOne(Enterprise));
export const updateEnterprise = asyncHandler(updateOne(Enterprise));
export const deleteEnterprise = asyncHandler(deleteOne(Enterprise));