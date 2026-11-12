import mongoose, { Schema, Document } from "mongoose";

export interface IAuditLog extends Document {
  actorId: string;
  actorEmail: string;
  action: string;
  targetResource: string;
  targetId?: string;
  outcome: "SUCCESS" | "FAILURE" | "WARNING";
  ipAddress?: string;
  details?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    actorId: { type: String, required: true, index: true },
    actorEmail: { type: String, required: true, index: true },
    action: { type: String, required: true, index: true },
    targetResource: { type: String, required: true, index: true },
    targetId: { type: String },
    outcome: {
      type: String,
      enum: ["SUCCESS", "FAILURE", "WARNING"],
      default: "SUCCESS",
    },
    ipAddress: { type: String },
    details: { type: String },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const AuditLog = mongoose.model<IAuditLog>("AuditLog", AuditLogSchema);
export default AuditLog;
