import { Router } from "express";
import userAuth from "../middleware/userAuth.js";

import {
  createOperationExecution,
  getOperationExecutions,
  getOperationExecution,
  updateOperationExecution,
} from "../controllers/web/operationExecution.controller.js";

const router = Router();

router.use(userAuth);

router.post("/", createOperationExecution);
router.get("/", getOperationExecutions);
router.get("/:id", getOperationExecution);
router.patch("/:id", updateOperationExecution);

export default router;