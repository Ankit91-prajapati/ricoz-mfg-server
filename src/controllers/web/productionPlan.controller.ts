import { Request, Response } from "express";
import mongoose from "mongoose";
import { ProductionPlan } from "../../models/productionPlan.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

function sanitizePlanPayload(payload: any, userId?: string) {
  const clean = { ...payload };
  if (!clean.product || !mongoose.Types.ObjectId.isValid(clean.product)) {
    delete clean.product;
  }
  const creatorCandidate = userId || clean.createdBy;
  if (creatorCandidate && mongoose.Types.ObjectId.isValid(creatorCandidate)) {
    clean.createdBy = new mongoose.Types.ObjectId(creatorCandidate);
  } else {
    delete clean.createdBy;
  }
  return clean;
}

export const createProductionPlan = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const cleanPayload = sanitizePlanPayload(req.body, user?.id);

    if (mongoose.connection.readyState >= 1) {
      const plan = await ProductionPlan.create(cleanPayload);
      const populated = await ProductionPlan.findById(plan._id).populate("product", "name code type");
      return res.status(201).json({
        success: true,
        message: "Production plan created successfully",
        data: populated || plan,
      });
    }

    const plan = operationalStore.createProductionPlan(req.body, user);
    return res.status(201).json({
      success: true,
      message: "Production plan created successfully",
      data: plan,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not create production plan" });
  }
};

export const getProductionPlans = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const query: any = {};
      if (user && user.role !== "admin" && user.role !== "supervisor") {
        if (mongoose.Types.ObjectId.isValid(user.id)) {
          query.createdBy = new mongoose.Types.ObjectId(user.id);
        }
      }
      const plans = await ProductionPlan.find(query)
        .populate("product", "name code type")
        .sort({ createdAt: -1 })
        .lean();

      return res.json({
        success: true,
        data: plans,
      });
    }

    const plans = operationalStore.getProductionPlans(user);
    return res.json({
      success: true,
      data: plans,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch production plans" });
  }
};

export const getProductionPlan = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const plan = await ProductionPlan.findById(req.params.id).populate("product", "name code type");

      if (!plan) {
        return res.status(404).json({
          success: false,
          message: "Production plan not found",
        });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && plan.createdBy && plan.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "Access denied to this production plan" });
      }

      return res.json({
        success: true,
        data: plan,
      });
    }

    const plan = operationalStore.getProductionPlanById(req.params.id as string, user);
    if (!plan) {
      return res.status(404).json({ success: false, message: "Production plan not found" });
    }

    return res.json({
      success: true,
      data: plan,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch production plan" });
  }
};

export const updateProductionPlan = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing = await ProductionPlan.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Production plan not found" });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.createdBy && existing.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to modify this plan" });
      }

      const cleanPayload = sanitizePlanPayload(req.body);
      const plan = await ProductionPlan.findByIdAndUpdate(req.params.id, cleanPayload, { new: true, runValidators: true })
        .populate("product", "name code type");
      return res.json({
        success: true,
        message: "Production plan updated successfully",
        data: plan,
      });
    }

    const plan = operationalStore.updateProductionPlan(req.params.id as string, req.body, user);
    if (!plan) {
      return res.status(404).json({ success: false, message: "Production plan not found" });
    }

    return res.json({
      success: true,
      message: "Production plan updated successfully",
      data: plan,
    });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not update plan" });
  }
};

export const deleteProductionPlan = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing = await ProductionPlan.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Production plan not found" });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.createdBy && existing.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete this plan" });
      }

      await ProductionPlan.findByIdAndDelete(req.params.id);
      return res.json({
        success: true,
        message: "Production plan deleted successfully",
      });
    }

    const deleted = operationalStore.deleteProductionPlan(req.params.id as string, user);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Production plan not found" });
    }

    return res.json({
      success: true,
      message: "Production plan deleted successfully",
    });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not delete plan" });
  }
};
