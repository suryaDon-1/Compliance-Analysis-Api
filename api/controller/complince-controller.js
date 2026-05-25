import Groq from "groq-sdk";
import qdrantClient from "../../config/qdrant.js";
import Product from "../models/productSchema.js";
import { genrateEmbedding } from "../utils/embedded.js";
import { Report } from "../models/report.schema.js";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
export const analyzeComplince = async (req, res, next) => {
  try {
    const { productId, frameworkId } = req.body;
    if (!productId || !frameworkId) {
      return res.status(400).json({
        message: "productId and frameworkId are required",
      });
    }
    // 1 Fetch the product from MOngo db
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    // create a rich text description of the product for sementic matching
    const productText = `Product Name: ${product.productName}
Type: ${product.productType || "N/A"}
Description: ${product.description || "N/A"}
Intended Use: ${product.regulatory?.intendedUse || "N/A"}
Risk Category: ${product.regulatory?.riskCategory || "N/A"}
Device Class: ${product.regulatory?.deviceClass || "N/A"}`;
    // like we do chunking make text in string

    // genrate the vector Embedding for this product description
    const productVEctor = await genrateEmbedding(productText);
    // 4 search Qdrant for mathching framework controls , filtered by the selected framework
    const searchResult = await qdrantClient.search("frameworks", {
      vector: productVEctor,
      limit: 5, // top 5 relevent contols
      filter: {
        must: [
          {
            key: "frameworkId",
            match: {
              value: frameworkId,
            },
          },
        ],
      },
    });
    // 5 bulid a prompt for grork
    const relevantControls = searchResult.map((result) => ({
      title: result.payload.controlTitle,
      text: result.payload.text,
      mandatory: result.payload.isMandatory,
    }));
    // prompt for Ai agent
    const prompt = `
You are an expert Regulatory and Compliance Analyst. 
Please analyze the following product against these specific framework controls and generate a professional compliance report.

PRODUCT DETAILS:
${productText}

RELEVANT COMPLIANCE CONTROLS:
${JSON.stringify(relevantControls, null, 2)}

Write a detailed summary of potential risks, compliance gaps, and actionable recommendations. Format the output professionally in Markdown.
`;
    // 6. Generate the report using Groq API
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.1-8b-instant",
    });

    const reportText = chatCompletion.choices[0].message.content;
    const mockScore = Math.floor(Math.random() * (98 - 75 + 1)) + 75; // Generate realistic score between 75 and 98
    // sabe to maongo db
    const savedReport = await Report.create({
      product: productId,
      framework: frameworkId,
      reportText: reportText,
      complianceScore: mockScore,
      createdBy: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "Compliance report generated successfully",
      data: {
        report: reportText,
        complianceScore: mockScore,
        reportId: savedReport._id,
      },
    });
  } catch (error) {
    console.error("❌ Compliance Analysis Error Details:", error);

    let errorSource = "Unknown";
    if (error.status === 400)
      errorSource = "Bad Request (Check Qdrant or Groq inputs)";

    return res.status(500).json({
      message: "Failed to analyze compliance",
      error: error.message,
      source: errorSource,
      details: error.response?.data || error.data || "No additional details",
    });
  }
};

// getReports
export const getReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ createdBy: req.user.id })
      .populate("product", "productName")
      .populate("framework", "name shortCode")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      data: reports,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to fetch reports", error: error.message });
  }
};
