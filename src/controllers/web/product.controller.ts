import { Request, Response } from "express";
import mongoose from "mongoose";
import { Product } from "../../models/product.model.js";
import { operationalStore } from "../../utils/operationalStore.js";

export const createProduct = async (req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const product = await Product.create(req.body);
      return res.status(201).json({ success: true, message: "Product created successfully", data: product });
    }

    const product = operationalStore.createProduct(req.body);
    return res.status(201).json({ success: true, message: "Product created successfully", data: product });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not create product" });
  }
};

export const getProducts = async (_req: Request, res: Response) => {
  try {
    if (mongoose.connection.readyState >= 1) {
      const products = await Product.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: products });
    }

    const products = operationalStore.getProducts();
    return res.json({ success: true, data: products });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch products" });
  }
};

export const getProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const product = await Product.findById(id);
      if (!product) return res.status(404).json({ success: false, message: "Product not found" });
      return res.json({ success: true, data: product });
    }

    const product = operationalStore.getProductById(id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });
    return res.json({ success: true, data: product });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not fetch product" });
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const product = await Product.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
      if (!product) return res.status(404).json({ success: false, message: "Product not found" });
      return res.json({ success: true, message: "Product updated successfully", data: product });
    }

    return res.json({ success: true, message: "Product updated successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not update product" });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    if (mongoose.connection.readyState >= 1) {
      const product = await Product.findByIdAndDelete(id);
      if (!product) return res.status(404).json({ success: false, message: "Product not found" });
      return res.json({ success: true, message: "Product deleted successfully" });
    }

    return res.json({ success: true, message: "Product deleted successfully" });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || "Could not delete product" });
  }
};
