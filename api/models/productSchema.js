import mongoose from "mongoose";
import { randomUUID } from "crypto";
import { timeStamp } from "console";
const productSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      default: () => randomUUID(),
      unique: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Auth",
    },
    //basic info
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    productcode: {
      type: String,
    },
    description: String,
    productType: {
      type: String,
      enum: [
        "drug",
        "medical_device",
        "software",
        "ai_system",
        "diagonistic",
        "other",
      ],
    },
    images: [
      {
        url: String,
        publicId: String,
      },
    ],
    // regulatiry
    regulatory: {
      // it define class => high class // 1copy //med //2 cpoy
      deviceClass: String,
      riskCategory: {
        type: String,
        enum: ["low", "med", "high", "critical"],
      },
      intendedUse: String,
      market: [String],
      approvals: [
        { authority: String, approvalNumber: String, approvalDate: Date },
      ],
    },
    //complince
    complianceStatus: {
      type: String,
      enum: ["draft", "under_review", "compliant", "non-commplinat"],
      default: "under_review",
    },

    complianceScore: {
      type: Number,
      default: 0,
    },

    vectorIndexed: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);
const Product = mongoose.model("Product", productSchema);
export default Product;
