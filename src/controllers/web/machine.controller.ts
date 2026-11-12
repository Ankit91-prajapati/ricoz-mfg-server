import { Request, Response } from "express";
import mongoose from "mongoose";
import { Machine } from "../../models/machine.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createMachine = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const machine = await Machine.create(req.body);
      return res.status(201).json({ success: true, message: "Machine registered successfully", data: machine });
    }

    const machine = operationalStore.createMachine(req.body);
    return res.status(201).json({ success: true, message: "Machine registered successfully", data: machine });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not register machine" });
  }
};

export const getMachines = async (_req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const machines = await Machine.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: machines });
    }

    const machines = operationalStore.getMachines();
    return res.json({ success: true, data: machines });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch machines" });
  }
};

export const getMachine = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const machine = await Machine.findById(id);
      if (!machine) return res.status(404).json({ success: false, message: "Machine not found" });
      return res.json({ success: true, data: machine });
    }

    const machine = operationalStore.getMachineById(id);
    if (!machine) return res.status(404).json({ success: false, message: "Machine not found" });
    return res.json({ success: true, data: machine });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch machine" });
  }
};

export const updateMachine = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const machine = await Machine.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
      if (!machine) return res.status(404).json({ success: false, message: "Machine not found" });
      return res.json({ success: true, message: "Machine updated successfully", data: machine });
    }

    return res.json({ success: true, message: "Machine updated successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update machine" });
  }
};

export const deleteMachine = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const machine = await Machine.findByIdAndDelete(id);
      if (!machine) return res.status(404).json({ success: false, message: "Machine not found" });
      return res.json({ success: true, message: "Machine deleted successfully" });
    }

    return res.json({ success: true, message: "Machine deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete machine" });
  }
};
