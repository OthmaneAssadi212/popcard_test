import Client from "../models/Client.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createOne,
  getAll,
  getOne,
  updateOne,
  deleteOne,
} from "./factoryController.js";

export const createClient = asyncHandler(createOne(Client));
export const getClients = asyncHandler(getAll(Client, "enterpriseId"));
export const getClientById = asyncHandler(getOne(Client, "enterpriseId"));
export const updateClient = asyncHandler(updateOne(Client));
export const deleteClient = asyncHandler(deleteOne(Client));