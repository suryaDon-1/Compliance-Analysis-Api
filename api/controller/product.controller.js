import { json } from "stream/consumers";
import Product from "../models/productSchema.js";
export const createProduct = async (req, res, next) => {
  try {
    const {
      productName,
      productcode,
      description,
      productType,
      company,
      createdBy,
      complianceStatus,
      complianceScore,
      approvals,
      deviceClass,
      intendedUse,
      market,
    } = req.body;

    const regulatory = {
      deviceClass,
      intendedUse,
      market: market ? JSON.parse(market) : [],
      approvals: approvals ? JSON.parse(approvals) : [],
    };

    const images =
      req.files?.map((img) => ({
        url: img.path,
        publicId: img.filename,
      })) || [];

    const productset = await Product.create({
      productName,
      productcode,
      description,
      productType,
      company,
      createdBy,
      complianceStatus,
      complianceScore,
      regulatory,
      images,
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: productset,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getProduct = async (req, res, next) => {
  try {
    const { companyId } = req.params;
    const products = await Product.find({
      company: companyId,
    });

    if (!products || products.length === 0) {
      return res.status(404).json({
        message: "No products found for this company",
      });
    }

    return res.status(200).json({
      success: true,
      data: products,
    });

  } catch (error) {
    console.log(error)
    return res.status(500).json({
      message: "Internal error: " + error.message,
    });
  }
};

//get all
export const getAllProducts = async (req, res, next) => {
  try {
    const products = await Product.find();

    if (!products || products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No products found",
      });
    }

    return res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Internal error: " + error.message,
    });
  }
};