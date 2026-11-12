import { Request, Response } from "express";
import mongoose from "mongoose";
import { PurchaseOrder } from "../../models/purchaseOrder.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createPurchaseOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const payload = { ...req.body, createdBy: user?.id };

    if (mongoose.connection.readyState >= 1) {
      const purchaseOrder = await PurchaseOrder.create(payload);
      return res.status(201).json({
        success: true,
        message: "Purchase order created successfully",
        data: purchaseOrder,
      });
    }

    const purchaseOrder = operationalStore.createPurchaseOrder(payload, user);
    return res.status(201).json({
      success: true,
      message: "Purchase order created successfully",
      data: purchaseOrder,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not create purchase order" });
  }
};

export const getPurchaseOrders = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const query: any = {};
      if (user && user.role !== "admin" && user.role !== "supervisor") {
        query.createdBy = user.id;
      }
      const purchaseOrders = await PurchaseOrder.find(query)
        .populate("supplier", "name code email")
        .populate("items.product", "name code price")
        .sort({ createdAt: -1 })
        .lean();

      return res.json({
        success: true,
        data: purchaseOrders,
      });
    }

    const purchaseOrders = operationalStore.getPurchaseOrders(user);
    return res.json({
      success: true,
      data: purchaseOrders,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch purchase orders" });
  }
};

export const getPurchaseOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const purchaseOrder = await PurchaseOrder.findById(req.params.id)
        .populate("supplier", "name code email")
        .populate("items.product", "name code price");

      if (!purchaseOrder) {
        return res.status(404).json({ success: false, message: "Purchase order not found" });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && purchaseOrder.createdBy && purchaseOrder.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "Access denied" });
      }

      return res.json({ success: true, data: purchaseOrder });
    }

    const purchaseOrder = operationalStore.getPurchaseOrders(user).find((p) => p._id === req.params.id);
    if (!purchaseOrder) {
      return res.status(404).json({ success: false, message: "Purchase order not found" });
    }

    return res.json({ success: true, data: purchaseOrder });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch purchase order" });
  }
};

export const updatePurchaseOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await PurchaseOrder.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Purchase order not found" });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.createdBy && existing.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to modify this purchase order" });
      }

      const purchaseOrder = await PurchaseOrder.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      return res.json({
        success: true,
        message: "Purchase order updated successfully",
        data: purchaseOrder,
      });
    }

    const purchaseOrder = operationalStore.updatePurchaseOrder(req.params.id as string, req.body, user);
    if (!purchaseOrder) {
      return res.status(404).json({ success: false, message: "Purchase order not found" });
    }

    return res.json({
      success: true,
      message: "Purchase order updated successfully",
      data: purchaseOrder,
    });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not update purchase order" });
  }
};

export const deletePurchaseOrder = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await PurchaseOrder.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Purchase order not found" });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.createdBy && existing.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete this purchase order" });
      }

      await PurchaseOrder.findByIdAndDelete(req.params.id);
      return res.json({ success: true, message: "Purchase order deleted successfully" });
    }

    const deleted = operationalStore.deletePurchaseOrder(req.params.id as string, user);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Purchase order not found" });
    }

    return res.json({ success: true, message: "Purchase order deleted successfully" });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not delete purchase order" });
  }
};
