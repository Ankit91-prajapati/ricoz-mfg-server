import express from "express";
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRouter from "./routes/auth.routes.js";
import adminRouter from "./routes/admin.route.js";
import userRouter from "./routes/user.route.js";
import productRoutes from "./routes/product.route.js";
import machineRoutes from "./routes/machine.routes.js";
import productionPlanRoutes from "./routes/productionPlan.routes.js";
import workOrderRoutes from "./routes/workOrder.routes.js";
import operationExecutionRoutes from "./routes/operationExecution.routes.js";
import qualityIssueRoutes from "./routes/qualityIssue.routes.js";
import maintenanceWorkOrderRoutes from "./routes/maintenanceWorkOrder.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import supplierRoutes from "./routes/supplier.routes.js";
import purchaseOrderRoutes from "./routes/purchaseOrder.routes.js";
import bomRoutes from "./routes/bom.routes.js";
import { paymentRouter, paymentWebhookRouter } from "./routes/payment.routes.js";

const app = express();

// Raw body webhook route must be mounted before express.json()
app.use("/api/v1/payments", paymentWebhookRouter);

app.use(express.json());
app.use(cookieParser());

// Robust CORS allowing Next.js client, local dev, and production origins
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "http://localhost:5173",
  process.env.VITE_FRONTEND_URL,
  process.env.NEXT_PUBLIC_APP_URL,
].filter(Boolean) as string[];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:")
      ) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-admin-key", "Cookie", "x-access-token"],
  })
);

// Database connection hook
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

// Health check
app.get("/", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "Ricoz MFG Backend API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    database: {
      connected: mongoose.connection.readyState >= 1,
      readyState: mongoose.connection.readyState,
      hasUriConfigured: Boolean(process.env.MONGODB_URI),
    },
  });
});

// Routes
app.use("/api/auth", authRouter);
app.use("/user", userRouter);
app.use("/admin", adminRouter);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/machines", machineRoutes);
app.use("/api/v1/production-plans", productionPlanRoutes);
app.use("/api/v1/work-orders", workOrderRoutes);
app.use("/api/v1/operation-executions", operationExecutionRoutes);
app.use("/api/v1/quality-issues", qualityIssueRoutes);
app.use("/api/v1/maintenance-work-orders", maintenanceWorkOrderRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/suppliers", supplierRoutes);
app.use("/api/v1/purchase-orders", purchaseOrderRoutes);
app.use("/api/v1/boms", bomRoutes);
app.use("/api/v1/payments", paymentRouter);

// Vercel export
export default app;

// Local development only
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Ricoz MFG Backend running on port ${PORT}`);
  });
}
