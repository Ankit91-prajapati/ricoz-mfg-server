import { Request, Response } from "express";
import mongoose from "mongoose";
import { OperationExecution } from "../../models/operationExecution.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createOperationExecution = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const payload = { ...req.body, operatorId: user?.id || req.body.operatorId };

    if (mongoose.connection.readyState >= 1) {
      const operation = await OperationExecution.create(payload);
      return res.status(201).json({ success: true, message: "Operation execution logged successfully", data: operation });
    }

    const operation = operationalStore.createOperation(payload, user);
    return res.status(201).json({ success: true, message: "Operation execution logged successfully", data: operation });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not log operation" });
  }
};

export const getOperationExecutions = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (mongoose.connection.readyState >= 1) {
      const query: any = {};
      if (user && user.role !== "admin" && user.role !== "supervisor") {
        query.operatorId = user.id;
      }
      const operations = await OperationExecution.find(query)
        .populate("workOrder", "workOrderNumber status")
        .populate("machine", "name code")
        .sort({ createdAt: -1 })
        .lean();

      return res.json({ success: true, data: operations });
    }

    const operations = operationalStore.getOperations(user);
    return res.json({ success: true, data: operations });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch operations" });
  }
};

export const getOperationExecution = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const operation = await OperationExecution.findById(req.params.id)
        .populate("workOrder", "workOrderNumber status")
        .populate("machine", "name code");
      if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });
      return res.json({ success: true, data: operation });
    }

    const operation = operationalStore.getOperations().find((o) => o._id === req.params.id);
    if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });
    return res.json({ success: true, data: operation });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch operation" });
  }
};

export const updateOperationExecution = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const operation = await OperationExecution.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });
      return res.json({ success: true, message: "Operation execution updated successfully", data: operation });
    }

    const operation = operationalStore.updateOperation(req.params.id as string, req.body);
    if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });
    return res.json({ success: true, message: "Operation execution updated successfully", data: operation });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update operation" });
  }
};

export const deleteOperationExecution = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const operation = await OperationExecution.findByIdAndDelete(req.params.id);
      if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });
      return res.json({ success: true, message: "Operation execution deleted successfully" });
    }

    const deleted = operationalStore.deleteOperation(req.params.id as string);
    if (!deleted) return res.status(404).json({ success: false, message: "Operation execution not found" });
    return res.json({ success: true, message: "Operation execution deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete operation" });
  }
};
