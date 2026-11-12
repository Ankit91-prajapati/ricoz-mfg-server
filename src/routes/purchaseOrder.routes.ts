import { Router } from "express";
import userAuth from "../middleware/userAuth.js";

import {
  createPurchaseOrder,
  getPurchaseOrders,
  getPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
} from "../controllers/web/purchaseOrder.controller.js";

const router = Router();

router.use(userAuth);

router.post("/", createPurchaseOrder);
router.get("/", getPurchaseOrders);
router.get("/:id", getPurchaseOrder);
router.patch("/:id", updatePurchaseOrder);
router.delete("/:id", deletePurchaseOrder);

export default router;