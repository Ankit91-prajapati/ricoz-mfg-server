import { Request, Response } from "express";
import mongoose from "mongoose";
import { WorkOrder } from "../../models/workorder.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

function sanitizeWorkOrderPayload(payload: any, userId?: string) {
  const clean = { ...payload };
  if (!clean.productionPlan || !mongoose.Types.ObjectId.isValid(clean.productionPlan)) {
    delete clean.productionPlan;
  }
  const creatorCandidate = userId || clean.createdBy;
  if (creatorCandidate && mongoose.Types.ObjectId.isValid(creatorCandidate)) {
    clean.createdBy = new mongoose.Types.ObjectId(creatorCandidate);
  } else {
    delete clean.createdBy;
  }
  if (!clean.startDate) delete clean.startDate;
  if (!clean.dueDate) delete clean.dueDate;
  return clean;
}

export const createWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const cleanPayload = sanitizeWorkOrderPayload(req.body, user?.id);

    if (mongoose.connection.readyState >= 1) {
      const workOrder = await WorkOrder.create(cleanPayload);
      const populated = await WorkOrder.findById(workOrder._id)
        .populate("product", "name code type")
        .populate("productionPlan", "planNumber status");
      return res.status(201).json({
        success: true,
        message: "Work order created successfully",
        data: populated || workOrder,
      });
    }

    const workOrder = operationalStore.createWorkOrder(req.body, user);
    return res.status(201).json({
      success: true,
      message: "Work order created successfully",
      data: workOrder,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not create work order" });
  }
};

export const getWorkOrders = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const query: any = {};
      if (user && user.role !== "admin" && user.role !== "supervisor") {
        if (mongoose.Types.ObjectId.isValid(user.id)) {
          const userOid = new mongoose.Types.ObjectId(user.id);
          query.$or = [{ createdBy: userOid }, { assignedTo: userOid }];
        }
      }

      const workOrders = await WorkOrder.find(query)
        .populate("product", "name code type")
        .populate("productionPlan", "planNumber status")
        .sort({ createdAt: -1 })
        .lean();

      return res.json({
        success: true,
        data: workOrders,
      });
    }

    const workOrders = operationalStore.getWorkOrders(user);
    return res.json({
      success: true,
      data: workOrders,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch work orders" });
  }
};

export const getWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const workOrder = await WorkOrder.findById(req.params.id)
        .populate("product", "name code type")
        .populate("productionPlan", "planNumber status");

      if (!workOrder) {
        return res.status(404).json({ success: false, message: "Work order not found" });
      }

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        workOrder.createdBy &&
        workOrder.createdBy.toString() !== user.id &&
        (workOrder as any).assignedTo?.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "Access denied" });
      }

      return res.json({ success: true, data: workOrder });
    }

    const workOrder = operationalStore.getWorkOrderById(req.params.id as string, user);
    if (!workOrder) {
      return res.status(404).json({ success: false, message: "Work order not found" });
    }

    return res.json({ success: true, data: workOrder });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch work order" });
  }
};

export const updateWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await WorkOrder.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Work order not found" });
      }

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        existing.createdBy &&
        existing.createdBy.toString() !== user.id &&
        existing.assignedTo?.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "You do not have permission to modify this work order" });
      }

      const cleanPayload = sanitizeWorkOrderPayload(req.body);
      const workOrder = await WorkOrder.findByIdAndUpdate(req.params.id, cleanPayload, { new: true, runValidators: true })
        .populate("product", "name code type")
        .populate("productionPlan", "planNumber status");
      return res.json({
        success: true,
        message: "Work order updated successfully",
        data: workOrder,
      });
    }

    const workOrder = operationalStore.updateWorkOrder(req.params.id as string, req.body, user);
    if (!workOrder) {
      return res.status(404).json({ success: false, message: "Work order not found" });
    }

    return res.json({
      success: true,
      message: "Work order updated successfully",
      data: workOrder,
    });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not update work order" });
  }
};

export const deleteWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await WorkOrder.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Work order not found" });
      }

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        existing.createdBy &&
        existing.createdBy.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete this work order" });
      }

      await WorkOrder.findByIdAndDelete(req.params.id);
      return res.json({
        success: true,
        message: "Work order deleted successfully",
      });
    }

    const deleted = operationalStore.deleteWorkOrder(req.params.id as string, user);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Work order not found" });
    }

    return res.json({
      success: true,
      message: "Work order deleted successfully",
    });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not delete work order" });
  }
};
