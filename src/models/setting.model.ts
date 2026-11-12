import mongoose, { Schema, Document } from "mongoose";

export interface ISetting extends Document {
  key: string;
  plantName: string;
  plantCode: string;
  timezone: string;
  contactEmail: string;
  maintenanceWindow: string;
  systemBanner?: string;
  autoBackups: boolean;
  mfaEnforced: boolean;
  sessionTimeoutMinutes: number;
  updatedBy?: string;
  updatedAt: Date;
}

const SettingSchema = new Schema<ISetting>(
  {
    key: { type: String, required: true, unique: true, default: "global_config" },
    plantName: { type: String, default: "Ricoz Manufacturing Facility #1" },
    plantCode: { type: String, default: "RICOZ-PLANT-01" },
    timezone: { type: String, default: "Asia/Kolkata" },
    contactEmail: { type: String, default: "operations@ricoz.mfg" },
    maintenanceWindow: { type: String, default: "Sunday 02:00 - 06:00 IST" },
    systemBanner: { type: String, default: "" },
    autoBackups: { type: Boolean, default: true },
    mfaEnforced: { type: Boolean, default: false },
    sessionTimeoutMinutes: { type: Number, default: 60 },
    updatedBy: { type: String, default: "System Admin" },
  },
  { timestamps: true }
);

export const Setting = mongoose.model<ISetting>("Setting", SettingSchema);
export default Setting;
