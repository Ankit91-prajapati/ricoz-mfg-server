import { Router } from "express";
import userAuth from "../middleware/userAuth.js";

import {
  createMaintenanceWorkOrder,
  getMaintenanceWorkOrders,
  getMaintenanceWorkOrder,
  updateMaintenanceWorkOrder,
  deleteMaintenanceWorkOrder,
} from "../controllers/web/maintenanceWorkOrder.controller.js";

const router = Router();

router.use(userAuth);

router.post("/", createMaintenanceWorkOrder);
router.get("/", getMaintenanceWorkOrders);
router.get("/:id", getMaintenanceWorkOrder);
router.patch("/:id", updateMaintenanceWorkOrder);
router.delete("/:id", deleteMaintenanceWorkOrder);

export default router;