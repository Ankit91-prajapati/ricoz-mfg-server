import express, { Router } from "express";
import userAuth from "../middleware/userAuth.js";
import {
  createOrder,
  getMyPayments,
  getPaymentReceipt,
  handleWebhook,
  verifyPayment,
} from "../controllers/web/payment.controller.js";

export const paymentWebhookRouter = Router();
paymentWebhookRouter.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  handleWebhook
);

export const paymentRouter = Router();
paymentRouter.use(userAuth);
paymentRouter.post("/create-order", createOrder);
paymentRouter.post("/verify", verifyPayment);
paymentRouter.get("/me", getMyPayments);
paymentRouter.get("/:orderId/receipt", getPaymentReceipt);
