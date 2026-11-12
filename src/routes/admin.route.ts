import { Router } from "express";
import {
  showUsersData,
  updateUserRole,
  updateUserStatus,
  getAdminStats,
  getAuditLogs,
  getMasterDataCounts,
  getSettings,
  updateSettings,
} from "../controllers/admin/admin.controller.js";
import userAuth from "../middleware/userAuth.js";
import requireRole from "../middleware/userRole.js";

const adminRouter = Router();

// Apply auth and admin role check to all admin routes
adminRouter.use(userAuth, requireRole("admin"));

// User management
adminRouter.get("/data", showUsersData);
adminRouter.get("/users", showUsersData);
adminRouter.patch("/users/:id/role", updateUserRole);
adminRouter.patch("/users/:id/status", updateUserStatus);

// System overview stats
adminRouter.get("/stats", getAdminStats);

// Master data summary counts
adminRouter.get("/master-data", getMasterDataCounts);

// Audit logs
adminRouter.get("/audit-logs", getAuditLogs);

// System settings
adminRouter.get("/settings", getSettings);
adminRouter.put("/settings", updateSettings);

export default adminRouter;
