import { Request, Response } from "express";
import mongoose from "mongoose";
import { BOM } from "../../models/bom.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createBOM = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const payload = { ...req.body, createdBy: user?.id };

    if (mongoose.connection.readyState >= 1) {
      const bom = await BOM.create(payload);
      return res.status(201).json({ success: true, message: "BOM created successfully", data: bom });
    }

    const bom = operationalStore.createBom(payload, user);
    return res.status(201).json({ success: true, message: "BOM created successfully", data: bom });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not create BOM" });
  }
};

export const getBOMs = async (_req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const boms = await BOM.find()
        .populate("product", "name code type")
        .populate("components.component", "name code type unit")
        .sort({ createdAt: -1 })
        .lean();

      return res.json({ success: true, data: boms });
    }

    const boms = operationalStore.getBoms();
    return res.json({ success: true, data: boms });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch BOMs" });
  }
};

export const getBOM = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const bom = await BOM.findById(id)
        .populate("product", "name code type")
        .populate("components.component", "name code type unit");
      if (!bom) return res.status(404).json({ success: false, message: "BOM not found" });
      return res.json({ success: true, data: bom });
    }

    const bom = operationalStore.getBoms().find((b) => b._id === id);
    if (!bom) return res.status(404).json({ success: false, message: "BOM not found" });
    return res.json({ success: true, data: bom });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch BOM" });
  }
};

export const updateBOM = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const bom = await BOM.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
      if (!bom) return res.status(404).json({ success: false, message: "BOM not found" });
      return res.json({ success: true, message: "BOM updated successfully", data: bom });
    }

    const bom = operationalStore.updateBom(id, req.body);
    if (!bom) return res.status(404).json({ success: false, message: "BOM not found" });
    return res.json({ success: true, message: "BOM updated successfully", data: bom });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update BOM" });
  }
};

export const deleteBOM = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const bom = await BOM.findByIdAndDelete(id);
      if (!bom) return res.status(404).json({ success: false, message: "BOM not found" });
      return res.json({ success: true, message: "BOM deleted successfully" });
    }

    const deleted = operationalStore.deleteBom(id);
    if (!deleted) return res.status(404).json({ success: false, message: "BOM not found" });
    return res.json({ success: true, message: "BOM deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete BOM" });
  }
};
