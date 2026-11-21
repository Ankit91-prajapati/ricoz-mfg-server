import { Request, Response } from "express";
import mongoose from "mongoose";
import { MaintenanceWorkOrder } from "../../models/maintenenceWorkOrder.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

function sanitizeMaintenancePayload(payload: any, userId?: string) {
  const clean = { ...payload };
  if (!clean.machine || !mongoose.Types.ObjectId.isValid(clean.machine)) {
    delete clean.machine;
  }
  const creatorCandidate = userId || clean.createdBy;
  if (creatorCandidate && mongoose.Types.ObjectId.isValid(creatorCandidate)) {
    clean.createdBy = new mongoose.Types.ObjectId(creatorCandidate);
  } else {
    delete clean.createdBy;
  }
  if (clean.assignedTo && mongoose.Types.ObjectId.isValid(clean.assignedTo)) {
    clean.assignedTo = new mongoose.Types.ObjectId(clean.assignedTo);
  } else {
    delete clean.assignedTo;
  }
  if (!clean.scheduledDate) delete clean.scheduledDate;
  return clean;
}

export const createMaintenanceWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const cleanPayload = sanitizeMaintenancePayload(req.body, user?.id);

    if (mongoose.connection.readyState >= 1) {
      const order = await MaintenanceWorkOrder.create(cleanPayload);
      const populated = await MaintenanceWorkOrder.findById(order._id)
        .populate("machine", "name code type")
        .populate("assignedTo", "username email");
      return res.status(201).json({
        success: true,
        message: "Maintenance order logged successfully",
        data: populated || order,
      });
    }

    const order = operationalStore.createMaintenanceOrder(req.body, user);
    return res.status(201).json({ success: true, message: "Maintenance order logged successfully", data: order });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not log maintenance order" });
  }
};

export const getMaintenanceWorkOrders = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const query: any = {};
      if (user && user.role !== "admin" && user.role !== "supervisor") {
        if (mongoose.Types.ObjectId.isValid(user.id)) {
          const userOid = new mongoose.Types.ObjectId(user.id);
          query.$or = [{ assignedTo: userOid }, { createdBy: userOid }];
        }
      }
      const orders = await MaintenanceWorkOrder.find(query)
        .populate("machine", "name code type")
        .populate("assignedTo", "username email")
        .sort({ createdAt: -1 })
        .lean();

      return res.json({ success: true, data: orders });
    }

    const orders = operationalStore.getMaintenanceOrders(user);
    return res.json({ success: true, data: orders });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch maintenance orders" });
  }
};

export const getMaintenanceWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const order = await MaintenanceWorkOrder.findById(id)
        .populate("machine", "name code type")
        .populate("assignedTo", "username email");
      if (!order) return res.status(404).json({ success: false, message: "Maintenance order not found" });

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        order.createdBy &&
        order.createdBy.toString() !== user.id &&
        (order as any).assignedTo?._id?.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "Access denied to this maintenance order" });
      }

      return res.json({ success: true, data: order });
    }

    const order = operationalStore.getMaintenanceOrders(user).find((m) => m._id === id);
    if (!order) return res.status(404).json({ success: false, message: "Maintenance order not found" });
    return res.json({ success: true, data: order });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch maintenance order" });
  }
};

export const updateMaintenanceWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const existing: any = await MaintenanceWorkOrder.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: "Maintenance order not found" });

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        existing.createdBy &&
        existing.createdBy.toString() !== user.id &&
        existing.assignedTo?.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "You do not have permission to modify this maintenance order" });
      }

      const cleanPayload = sanitizeMaintenancePayload(req.body);
      const order = await MaintenanceWorkOrder.findByIdAndUpdate(id, cleanPayload, { new: true, runValidators: true })
        .populate("machine", "name code type")
        .populate("assignedTo", "username email");
      return res.json({ success: true, message: "Maintenance order updated successfully", data: order });
    }

    const order = operationalStore.updateMaintenanceOrder(id, req.body);
    if (!order) return res.status(404).json({ success: false, message: "Maintenance order not found" });
    return res.json({ success: true, message: "Maintenance order updated successfully", data: order });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update maintenance order" });
  }
};

export const deleteMaintenanceWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const existing: any = await MaintenanceWorkOrder.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: "Maintenance order not found" });

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        existing.createdBy &&
        existing.createdBy.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete this maintenance order" });
      }

      await MaintenanceWorkOrder.findByIdAndDelete(id);
      return res.json({ success: true, message: "Maintenance order deleted successfully" });
    }

    const deleted = operationalStore.deleteMaintenanceOrder(id);
    if (!deleted) return res.status(404).json({ success: false, message: "Maintenance order not found" });
    return res.json({ success: true, message: "Maintenance order deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete maintenance order" });
  }
};
