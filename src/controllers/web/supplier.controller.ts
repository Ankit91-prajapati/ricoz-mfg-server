import { Request, Response } from "express";
import mongoose from "mongoose";
import { Supplier } from "../../models/supplier.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createSupplier = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const payload = { ...req.body, createdBy: user?.id };

    if (mongoose.connection.readyState >= 1) {
      const supplier = await Supplier.create(payload);
      return res.status(201).json({
        success: true,
        message: "Supplier created successfully",
        data: supplier,
      });
    }

    const supplier = operationalStore.createSupplier(payload, user);
    return res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      data: supplier,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not create supplier" });
  }
};

export const getSuppliers = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const query: any = {};
      // User data isolation: ordinary users only see official verified vendors or their own vendors
      if (user && user.role !== "admin" && user.role !== "supervisor") {
        query.$or = [{ createdBy: { $exists: false } }, { createdBy: null }, { createdBy: user.id }];
      }

      const suppliers = await Supplier.find(query).sort({ createdAt: -1 }).lean();
      return res.json({
        success: true,
        data: suppliers,
      });
    }

    const suppliers = operationalStore.getSuppliers(user);
    return res.json({
      success: true,
      data: suppliers,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch suppliers" });
  }
};

export const getSupplier = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const supplier = await Supplier.findById(req.params.id);
      if (!supplier) {
        return res.status(404).json({ success: false, message: "Supplier not found" });
      }
      return res.json({ success: true, data: supplier });
    }

    const supplier = operationalStore.getSupplierById(req.params.id as string);
    if (!supplier) {
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }

    return res.json({ success: true, data: supplier });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch supplier" });
  }
};

export const updateSupplier = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await Supplier.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Supplier not found" });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.createdBy && existing.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to modify this vendor" });
      }

      const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      return res.json({
        success: true,
        message: "Supplier updated successfully",
        data: supplier,
      });
    }

    const supplier = operationalStore.updateSupplier(req.params.id as string, req.body, user);
    if (!supplier) {
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }

    return res.json({
      success: true,
      message: "Supplier updated successfully",
      data: supplier,
    });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not update supplier" });
  }
};

export const deleteSupplier = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await Supplier.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: "Supplier not found" });
      }

      if (user && user.role !== "admin" && user.role !== "supervisor" && existing.createdBy && existing.createdBy.toString() !== user.id) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete this vendor" });
      }

      await Supplier.findByIdAndDelete(req.params.id);
      return res.json({ success: true, message: "Supplier deleted successfully" });
    }

    const deleted = operationalStore.deleteSupplier(req.params.id as string, user);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Supplier not found" });
    }

    return res.json({ success: true, message: "Supplier deleted successfully" });
  } catch (error: any) {
    const isForbidden = error.message?.includes("FORBIDDEN");
    return res.status(isForbidden ? 403 : 500).json({ success: false, message: error.message || "Could not delete supplier" });
  }
};
