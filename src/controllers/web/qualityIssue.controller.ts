import { Request, Response } from "express";
import mongoose from "mongoose";
import { QualityIssue } from "../../models/qualityIssue.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createQualityIssue = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const payload = { ...req.body, inspector: user?.id || req.body.inspector };

    if (mongoose.connection.readyState >= 1) {
      const issue = await QualityIssue.create(payload);
      return res.status(201).json({ success: true, message: "Quality issue logged successfully", data: issue });
    }

    const issue = operationalStore.createQualityIssue(payload, user);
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
        query.inspector = user.id;
      }
      const issues = await QualityIssue.find(query)
        .populate("workOrder", "workOrderNumber status")
        .populate("product", "name code")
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
    if (mongoose.connection.readyState >= 1) {
      const issue = await QualityIssue.findById(req.params.id)
        .populate("workOrder", "workOrderNumber status")
        .populate("product", "name code");
      if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });
      return res.json({ success: true, data: issue });
    }

    const issue = operationalStore.getQualityIssues().find((q) => q._id === req.params.id);
    if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });
    return res.json({ success: true, data: issue });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch quality issue" });
  }
};

export const updateQualityIssue = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const issue = await QualityIssue.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });
      return res.json({ success: true, message: "Quality issue updated successfully", data: issue });
    }

    const issue = operationalStore.updateQualityIssue(req.params.id as string, req.body);
    if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });
    return res.json({ success: true, message: "Quality issue updated successfully", data: issue });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update quality issue" });
  }
};

export const deleteQualityIssue = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const issue = await QualityIssue.findByIdAndDelete(req.params.id);
      if (!issue) return res.status(404).json({ success: false, message: "Quality issue not found" });
      return res.json({ success: true, message: "Quality issue deleted successfully" });
    }

    const deleted = operationalStore.deleteQualityIssue(req.params.id as string);
    if (!deleted) return res.status(404).json({ success: false, message: "Quality issue not found" });
    return res.json({ success: true, message: "Quality issue deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete quality issue" });
  }
};
