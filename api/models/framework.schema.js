import mongoose from "mongoose";
import { randomUUID } from "crypto";

const FrameworkSchema = new mongoose.Schema(
  {
    // unnique user id
    uuid: {
      type: String,
      default: () => randomUUID(), //fn call to gen new val
      unique: true,
      index: true,
    },
    // name of the rule => food and drug asso
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // shortCode => shornt name FDA
    shortcode: {
      type: String,
      required: true,
      unique: true,
      upperCase: true,
    },
    // description about rules
    description: String,
    version: {
      type: String,
      default: "1.0",
    },
    // authority => organiztion who made that rule
    authority: {
      type: String,
    },
    country: {
      type: String,
    },
    appliedTo: {
      type: [String],
      enum: ["company", "product"],
    },
    industry: {
      type: String,
    },
    controls: [
      {
        controlledId: String,
        title: String,
        description: String,
        requimentText: String,
        maindatory: {
          type: Boolean,
          default: true,
        },
        weight: {
          type: Number,
          default: 10,
        },
         applicableTo: [String],
        productTypes: [String],
        industries: [String],
        risklevel: {
          type: String,
          enum: ["low", "medium", "high"],
          default: "medium",
        },
        tags: [String],
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Auth",
    },
  },
  { timestamps: true },
);

const Framework = mongoose.model("Framework", FrameworkSchema);
export default Framework;
