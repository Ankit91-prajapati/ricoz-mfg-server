import { Router } from "express";
import userAuth from "../middleware/userAuth.js";

import {
  createInventory,
  getInventory,
  getInventoryItem,
  updateInventory,
  deleteInventory,
} from "../controllers/web/inventory.controller.js";

const router = Router();

router.use(userAuth);

router.post("/", createInventory);
router.get("/", getInventory);
router.get("/:id", getInventoryItem);
router.patch("/:id", updateInventory);
router.delete("/:id", deleteInventory);

export default router;