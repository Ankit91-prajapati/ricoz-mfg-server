import { Request, Response } from "express";
import mongoose from "mongoose";
import { MaintenanceWorkOrder } from "../../models/maintenenceWorkOrder.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createMaintenanceWorkOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const payload = { ...req.body, createdBy: user?.id };

    if (mongoose.connection.readyState >= 1) {
      const order = await MaintenanceWorkOrder.create(payload);
      return res.status(201).json({ success: true, message: "Maintenance order logged successfully", data: order });
    }

    const order = operationalStore.createMaintenanceOrder(payload, user);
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
        query.assignedTo = user.id;
      }
      const orders = await MaintenanceWorkOrder.find(query)
        .populate("machine", "name code type")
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
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const order = await MaintenanceWorkOrder.findById(id).populate("machine", "name code type");
      if (!order) return res.status(404).json({ success: false, message: "Maintenance order not found" });
      return res.json({ success: true, data: order });
    }

    const order = operationalStore.getMaintenanceOrders().find((m) => m._id === id);
    if (!order) return res.status(404).json({ success: false, message: "Maintenance order not found" });
    return res.json({ success: true, data: order });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch maintenance order" });
  }
};

export const updateMaintenanceWorkOrder = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const order = await MaintenanceWorkOrder.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
      if (!order) return res.status(404).json({ success: false, message: "Maintenance order not found" });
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
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const order = await MaintenanceWorkOrder.findByIdAndDelete(id);
      if (!order) return res.status(404).json({ success: false, message: "Maintenance order not found" });
      return res.json({ success: true, message: "Maintenance order deleted successfully" });
    }

    const deleted = operationalStore.deleteMaintenanceOrder(id);
    if (!deleted) return res.status(404).json({ success: false, message: "Maintenance order not found" });
    return res.json({ success: true, message: "Maintenance order deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete maintenance order" });
  }
};
