import { Request, Response } from "express";
import mongoose from "mongoose";
import { Inventory } from "../../models/inventory.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createInventory = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const inventory = await Inventory.create(req.body);
      return res.status(201).json({ success: true, message: "Inventory record created successfully", data: inventory });
    }

    const inventory = operationalStore.createInventory(req.body);
    return res.status(201).json({ success: true, message: "Inventory record created successfully", data: inventory });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not create inventory record" });
  }
};

export const getInventories = async (_req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const inventories = await Inventory.find().populate("product", "name code type unit").sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: inventories });
    }

    const inventories = operationalStore.getInventory();
    return res.json({ success: true, data: inventories });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch inventory" });
  }
};

export const getInventoryItem = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const inventory = await Inventory.findById(id).populate("product", "name code type unit");
      if (!inventory) return res.status(404).json({ success: false, message: "Inventory record not found" });
      return res.json({ success: true, data: inventory });
    }

    const inventory = operationalStore.getInventory().find((i) => i._id === id);
    if (!inventory) return res.status(404).json({ success: false, message: "Inventory record not found" });
    return res.json({ success: true, data: inventory });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch inventory record" });
  }
};

export const updateInventory = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const inventory = await Inventory.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
      if (!inventory) return res.status(404).json({ success: false, message: "Inventory record not found" });
      return res.json({ success: true, message: "Inventory updated successfully", data: inventory });
    }

    const inventory = operationalStore.updateInventory(id, req.body);
    if (!inventory) return res.status(404).json({ success: false, message: "Inventory record not found" });
    return res.json({ success: true, message: "Inventory updated successfully", data: inventory });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update inventory" });
  }
};

export const deleteInventory = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const inventory = await Inventory.findByIdAndDelete(id);
      if (!inventory) return res.status(404).json({ success: false, message: "Inventory record not found" });
      return res.json({ success: true, message: "Inventory record deleted successfully" });
    }

    return res.json({ success: true, message: "Inventory record deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete inventory" });
  }
};

export { getInventories as getInventory };
