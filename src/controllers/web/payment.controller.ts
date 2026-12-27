import crypto from "node:crypto";
import { Request, Response } from "express";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import { Payment } from "../../models/payment.model.js";
import type { AuthenticatedUser } from "../../middleware/userAuth.js";

function getRazorpayConfig(): { keyId: string; keySecret: string } | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return null;
  }
  return { keyId, keySecret };
}

function safeCompareHex(expectedHex: string, actualHex: string): boolean {
  if (!expectedHex || !actualHex || expectedHex.length !== actualHex.length) {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const actualBuf = Buffer.from(actualHex, "utf8");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function getAuthenticatedUser(req: Request): AuthenticatedUser | undefined {
  return (req as Request & { user?: AuthenticatedUser }).user;
}

export const createOrder = async (req: Request, res: Response) => {
  try {
    const config = getRazorpayConfig();
    if (!config) {
      return res.status(503).json({
        success: false,
        message: "Payment gateway is not configured",
      });
    }

    const user = getAuthenticatedUser(req);
    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { amount, currency = "INR", purpose, referenceId, notes } = req.body ?? {};
    const parsedAmount = typeof amount === "string" ? Number(amount) : amount;
    if (typeof parsedAmount !== "number" || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "A positive numeric amount is required",
      });
    }

    const amountInPaise = Math.round(parsedAmount * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        message: "Minimum payment amount is INR 1.00",
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Database is temporarily unavailable",
      });
    }

    const normalizedCurrency =
      typeof currency === "string" && currency.trim()
        ? currency.trim().toUpperCase()
        : "INR";

    const razorpay = new Razorpay({
      key_id: config.keyId,
      key_secret: config.keySecret,
    });

    const receipt = `rcpt_${Date.now()}_${user.id.slice(0, 12)}`.slice(0, 40);
    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: normalizedCurrency,
      receipt,
      notes: notes && typeof notes === "object" ? notes : undefined,
    });

    await Payment.create({
      userId: user.id,
      orderId: order.id,
      amount: amountInPaise,
      currency: normalizedCurrency,
      status: "created",
      purpose: typeof purpose === "string" ? purpose : undefined,
      referenceId: typeof referenceId === "string" ? referenceId : undefined,
      notes: notes && typeof notes === "object" ? notes : undefined,
    });

    return res.status(201).json({
      success: true,
      orderId: order.id,
      amount: amountInPaise,
      currency: normalizedCurrency,
      keyId: config.keyId,
    });
  } catch (error: unknown) {
    const errObj =
      error && typeof error === "object"
        ? (error as {
            statusCode?: unknown;
            description?: unknown;
            message?: unknown;
            error?: { description?: unknown; message?: unknown };
          })
        : null;

    const rawDescription =
      errObj?.error?.description ??
      errObj?.description ??
      errObj?.error?.message ??
      (error instanceof Error ? error.message : undefined);

    const extractedDescription =
      typeof rawDescription === "string" && rawDescription.trim()
        ? rawDescription.trim()
        : undefined;

    const rawStatus = errObj?.statusCode;
    const statusCode =
      typeof rawStatus === "number" && rawStatus >= 400 && rawStatus <= 599
        ? rawStatus
        : 500;

    console.error("[Payment createOrder]", statusCode, extractedDescription || "Unknown error");

    return res.status(statusCode).json({
      success: false,
      message: extractedDescription || "Could not create payment order",
    });
  }
};

export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const config = getRazorpayConfig();
    if (!config) {
      return res.status(503).json({
        success: false,
        message: "Payment gateway is not configured",
      });
    }

    const user = getAuthenticatedUser(req);
    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body ?? {};
    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id.trim() ||
      !razorpay_payment_id.trim() ||
      !razorpay_signature.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required",
      });
    }

    const payment = await Payment.findOne({ orderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found",
      });
    }

    if (payment.userId !== user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you do not own this payment order",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", config.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!safeCompareHex(expectedSignature, razorpay_signature.trim())) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    if (payment.status === "paid") {
      return res.status(200).json({
        success: true,
        message: "Payment already verified",
        data: payment,
      });
    }

    payment.status = "paid";
    payment.paymentId = razorpay_payment_id;
    payment.signature = razorpay_signature.trim();
    await payment.save();

    return res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      data: payment,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not verify payment";
    return res.status(500).json({ success: false, message });
  }
};

export const getMyPayments = async (req: Request, res: Response) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const payments = await Payment.find({ userId: user.id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not fetch payments";
    return res.status(500).json({ success: false, message });
  }
};

export const getPaymentReceipt = async (req: Request, res: Response) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const orderId = typeof req.params.orderId === "string" ? req.params.orderId.trim() : "";
    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    const payment = await Payment.findOne({ orderId, userId: user.id }).lean();
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    if (payment.status !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Receipt is only available for paid orders",
      });
    }

    return res.status(200).json({
      receiptNumber: `RICOZ-${payment.orderId.slice(-8).toUpperCase()}`,
      orderId: payment.orderId,
      paymentId: payment.paymentId,
      amount: payment.amount,
      amountInPaise: payment.amount,
      amountInINR: (payment.amount / 100).toFixed(2),
      currency: payment.currency,
      status: payment.status,
      purpose: payment.purpose,
      referenceId: payment.referenceId,
      paidAt: payment.updatedAt,
      notes: payment.notes,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not fetch payment receipt";
    return res.status(500).json({ success: false, message });
  }
};

export const handleWebhook = async (req: Request, res: Response) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      return res.status(503).json({
        success: false,
        message: "Payment gateway is not configured",
      });
    }

    const signatureHeader = req.headers["x-razorpay-signature"];
    const receivedSignature =
      typeof signatureHeader === "string" ? signatureHeader.trim() : "";

    if (!receivedSignature || !Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Missing webhook signature or raw body",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(req.body)
      .digest("hex");

    if (!safeCompareHex(expectedSignature, receivedSignature)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature",
      });
    }

    const event = JSON.parse(req.body.toString("utf8")) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
          };
        };
      };
    };

    const orderId = event.payload?.payment?.entity?.order_id;
    const paymentId = event.payload?.payment?.entity?.id;

    if (orderId) {
      const payment = await Payment.findOne({ orderId });
      if (payment) {
        if (event.event === "payment.captured" && payment.status !== "paid") {
          payment.status = "paid";
          if (paymentId) payment.paymentId = paymentId;
          await payment.save();
        } else if (
          event.event === "payment.failed" &&
          payment.status !== "paid" &&
          payment.status !== "failed"
        ) {
          payment.status = "failed";
          if (paymentId) payment.paymentId = paymentId;
          await payment.save();
        }
      }
    }

    return res.status(200).json({ success: true, received: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Webhook processing failed";
    return res.status(500).json({ success: false, message });
  }
};
