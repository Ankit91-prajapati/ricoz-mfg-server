import { Router } from "express";
import userAuth from "../middleware/userAuth.js";

import {
  createWorkOrder,
  getWorkOrders,
  getWorkOrder,
  updateWorkOrder,
  deleteWorkOrder,
} from "../controllers/web/workOrder.controller.js";

const router = Router();

router.use(userAuth);

router.post("/", createWorkOrder);
router.get("/", getWorkOrders);
router.get("/:id", getWorkOrder);
router.patch("/:id", updateWorkOrder);
router.delete("/:id", deleteWorkOrder);

export default router;