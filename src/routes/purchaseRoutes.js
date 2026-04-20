import express from "express";
import { createPurchase } from "../controllers/purchaseController.js";

const purchaseRoutes = express.Router();

purchaseRoutes.post("/", createPurchase);

export default purchaseRoutes;