import { Request, Response } from "express";
import mongoose from "mongoose";
import { QualityIssue } from "../../models/qualityIssue.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

function sanitizeQualityPayload(payload: any, userId?: string) {
  const clean = { ...payload };
  if (!clean.product || !mongoose.Types.ObjectId.isValid(clean.product)) {
    delete clean.product;
  }
  if (!clean.machine || !mongoose.Types.ObjectId.isValid(clean.machine)) {
    delete clean.machine;
  }
  const inspectorCandidate = userId || clean.inspector;
  if (inspectorCandidate && mongoose.Types.ObjectId.isValid(inspectorCandidate)) {
    clean.inspector = new mongoose.Types.ObjectId(inspectorCandidate);
  } else {
    delete clean.inspector;
  }
  return clean;
}

export const createQualityIssue = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const cleanPayload = sanitizeQualityPayload(req.body, user?.id);

    if (mongoose.connection.readyState >= 1) {
      const issue = await QualityIssue.create(cleanPayload);
      const populated = await QualityIssue.findById(issue._id)
        .populate("workOrder", "workOrderNumber status")
        .populate("product", "name code")
        .populate("machine", "name code type");
      return res.status(201).json({ success: true, message: "Quality issue logged successfully", data: populated || issue });
    }

    const issue = operationalStore.createQualityIssue({ ...req.body, machine: req.body.machine }, user);
    return res.status(201).json({ success: true, message: "Quality issue logged successfully", data: issue });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not log quality issue" });
  }
};

export const getQualityIssues = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const query: any = {};
      if (user && user.role !== "admin" && user.role !== "supervisor") {
        if (mongoose.Types.ObjectId.isValid(user.id)) {
          query.inspector = new mongoose.Types.ObjectId(user.id);
        }
      }
      const issues = await QualityIssue.find(query)
        .populate("workOrder", "workOrderNumber status")
        .populate("product", "name code")
        .populate("machine", "name code type")
        .sort({ createdAt: -1 })
        .lean();

      return res.json({ success: true, data: issues });
    }

    const issues = operationalStore.getQualityIssues(user);
    return res.json({ success: true, data: issues });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch quality issues" });
  }
};

export const getQualityIssue = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;

    if (mongoose.connection.readyState >= 1) {
      const issue = await QualityIssue.findById(id)
        .populate("workOrder", "workOrderNumber status")
        .populate("product", "name code")
        .populate("machine", "name code type");
      if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });

      if (user && user.role !== "admin" && user.role !== "supervisor" && issue.inspector && issue.inspector.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "Access denied to this quality issue" });
      }

      return res.json({ success: true, data: issue });
    }

    const issue = operationalStore.getQualityIssues(user).find((q) => q._id === id);
    if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });
    return res.json({ success: true, data: issue });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch quality issue" });
  }
};

export const updateQualityIssue = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await QualityIssue.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: "Quality issue not found" });

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.inspector && existing.inspector.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to modify this quality issue" });
      }

      const cleanPayload = sanitizeQualityPayload(req.body);
      const issue = await QualityIssue.findByIdAndUpdate(id, cleanPayload, { new: true, runValidators: true })
        .populate("workOrder", "workOrderNumber status")
        .populate("product", "name code")
        .populate("machine", "name code type");
      return res.json({ success: true, message: "Quality issue updated successfully", data: issue });
    }

    const issue = operationalStore.updateQualityIssue(id, req.body);
    if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });
    return res.json({ success: true, message: "Quality issue updated successfully", data: issue });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update quality issue" });
  }
};

export const deleteQualityIssue = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await QualityIssue.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: "Quality issue not found" });

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.inspector && existing.inspector.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete this quality issue" });
      }

      await QualityIssue.findByIdAndDelete(id);
      return res.json({ success: true, message: "Quality issue deleted successfully" });
    }

    const deleted = operationalStore.deleteQualityIssue(id);
    if (!deleted) return res.status(404).json({ success: false, message: "Quality issue not found" });
    return res.json({ success: true, message: "Quality issue deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete quality issue" });
  }
};
