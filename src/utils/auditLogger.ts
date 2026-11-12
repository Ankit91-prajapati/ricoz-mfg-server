import mongoose from "mongoose";
import AuditLog from "../models/auditLog.model.js";
import { adminStore } from "./adminStore.js";

export async function recordAuditLog(params: {
  actorId?: string;
  actorEmail?: string;
  action: string;
  targetResource: string;
  targetId?: string;
  outcome?: "SUCCESS" | "FAILURE" | "WARNING";
  ipAddress?: string;
  details?: string;
  metadata?: Record<string, any>;
}) {
  const logData = {
    actorId: params.actorId || "system",
    actorEmail: params.actorEmail || "admin@ricoz.mfg",
    action: params.action,
    targetResource: params.targetResource,
    targetId: params.targetId,
    outcome: params.outcome || "SUCCESS",
    ipAddress: params.ipAddress,
    details: params.details,
    metadata: params.metadata || {},
  };

  // Always record in memory store
  const memoryLog = adminStore.addAuditLog(logData);

  // If MongoDB is connected, also record in database
  if (mongoose.connection.readyState >= 1) {
    try {
      const entry = new AuditLog(logData);
      await entry.save();
      return entry;
    } catch (error) {
      console.warn("Could not save audit log to MongoDB:", (error as Error).message);
    }
  }

  return memoryLog;
}
