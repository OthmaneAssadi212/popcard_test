import express from "express";
import {
  createEnterprise,
  getEnterprises,
  getEnterpriseById,
  updateEnterprise,
  deleteEnterprise,
} from "../controllers/enterpriseController.js";

const router = express.Router();

router.route("/").get(getEnterprises).post(createEnterprise);

router
  .route("/:id")
  .get(getEnterpriseById)
  .put(updateEnterprise)
  .delete(deleteEnterprise);

export default router;
