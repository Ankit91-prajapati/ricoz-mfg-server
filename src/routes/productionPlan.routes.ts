import { Router } from "express";
import userAuth from "../middleware/userAuth.js";

import {
  createProductionPlan,
  getProductionPlans,
  getProductionPlan,
  updateProductionPlan,
  deleteProductionPlan,
} from "../controllers/web/productionPlan.controller.js";

const router = Router();

router.use(userAuth);

router.post("/", createProductionPlan);
router.get("/", getProductionPlans);
router.get("/:id", getProductionPlan);
router.patch("/:id", updateProductionPlan);
router.delete("/:id", deleteProductionPlan);

export default router;