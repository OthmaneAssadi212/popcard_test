import express from "express";
import purchaseRoutes from "./purchaseRoutes.js";
import enterpriseRoutes from "./enterpriseRoutes.js";
import clientRoutes from "./clientRoutes.js";
import transactionRoutes from "./transactionRoutes.js";
import receiptRoutes from "./receiptRoutes.js";

const routes = express.Router();

routes.use("/purchases", purchaseRoutes);
routes.use("/enterprises", enterpriseRoutes);
routes.use("/clients", clientRoutes);
routes.use("/transactions", transactionRoutes);
routes.use("/receipts", receiptRoutes);
export default routes;