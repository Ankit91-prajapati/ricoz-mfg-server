import { Request, Response } from "express";
import mongoose from "mongoose";
import { OperationExecution } from "../../models/operationExecution.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

function sanitizeOperationPayload(payload: any, userId?: string) {
  const clean = { ...payload };
  if (!clean.machine || !mongoose.Types.ObjectId.isValid(clean.machine)) {
    delete clean.machine;
  }
  const operatorCandidate = clean.operator || clean.operatorId || userId;
  if (operatorCandidate && mongoose.Types.ObjectId.isValid(operatorCandidate)) {
    clean.operator = new mongoose.Types.ObjectId(operatorCandidate);
  } else {
    delete clean.operator;
  }
  delete clean.operatorId;
  return clean;
}

export const createOperationExecution = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const cleanPayload = sanitizeOperationPayload(req.body, user?.id);

    if (mongoose.connection.readyState >= 1) {
      const operation = await OperationExecution.create(cleanPayload);
      const populated = await OperationExecution.findById(operation._id)
        .populate("workOrder", "workOrderNumber status")
        .populate("machine", "name code type")
        .populate("operator", "username email");
      return res.status(201).json({
        success: true,
        message: "Operation execution logged successfully",
        data: populated || operation,
      });
    }

    const operation = operationalStore.createOperation(req.body, user);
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
        if (mongoose.Types.ObjectId.isValid(user.id)) {
          const userOid = new mongoose.Types.ObjectId(user.id);
          query.operator = userOid;
        }
      }
      const operations = await OperationExecution.find(query)
        .populate("workOrder", "workOrderNumber status")
        .populate("machine", "name code")
        .populate("operator", "username email")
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
    const user = (req as any).user;
    const id = req.params.id as string;

    if (mongoose.connection.readyState >= 1) {
      const operation = await OperationExecution.findById(id)
        .populate("workOrder", "workOrderNumber status")
        .populate("machine", "name code")
        .populate("operator", "username email");
      if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        operation.operator &&
        operation.operator._id?.toString() !== user.id &&
        operation.operator.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "Access denied to this operation execution" });
      }

      return res.json({ success: true, data: operation });
    }

    const operation = operationalStore.getOperations(user).find((o) => o._id === id);
    if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });
    return res.json({ success: true, data: operation });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch operation" });
  }
};

export const updateOperationExecution = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await OperationExecution.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: "Operation execution not found" });

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        existing.operator &&
        existing.operator.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "You do not have permission to modify this operation" });
      }

      const cleanPayload = sanitizeOperationPayload(req.body);
      const operation = await OperationExecution.findByIdAndUpdate(id, cleanPayload, { new: true, runValidators: true })
        .populate("workOrder", "workOrderNumber status")
        .populate("machine", "name code")
        .populate("operator", "username email");
      return res.json({ success: true, message: "Operation execution updated successfully", data: operation });
    }

    const operation = operationalStore.updateOperation(id, req.body);
    if (!operation) return res.status(404).json({ success: false, message: "Operation execution not found" });
    return res.json({ success: true, message: "Operation execution updated successfully", data: operation });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update operation" });
  }
};

export const deleteOperationExecution = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const id = req.params.id as string;

    if (mongoose.connection.readyState >= 1) {
      const existing: any = await OperationExecution.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: "Operation execution not found" });

      if (
        user &&
        user.role !== "admin" &&
        user.role !== "supervisor" &&
        existing.operator &&
        existing.operator.toString() !== user.id
      ) {
        return res.status(403).json({ success: false, message: "You do not have permission to delete this operation" });
      }

      await OperationExecution.findByIdAndDelete(id);
      return res.json({ success: true, message: "Operation execution deleted successfully" });
    }

    const deleted = operationalStore.deleteOperation(id);
    if (!deleted) return res.status(404).json({ success: false, message: "Operation execution not found" });
    return res.json({ success: true, message: "Operation execution deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete operation" });
  }
};
