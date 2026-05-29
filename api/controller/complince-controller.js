
import Groq from "groq-sdk";
import qdrantClient from "../../config/qdrant.js";
import Product from "../models/productSchema.js";
import { genrateEmbedding } from "../utils/embedded.js";
import { Report } from "../models/report.schema.js";
import Framework from "../models/framework.schema.js";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Status score mapping used for weighted compliance calculation
const STATUS_SCORES = {
  pass: 1,
  partial: 0.7,
  fail: 0,
  not_applicable: 0.1,
};

// ==============================
// APPROVAL SUMMARY TEXT
// ==============================

// Build readable approval summary text
const buildApprovalsSummary = (approvals = []) => {
  console.log("🟡 buildApprovalsSummary() called");
  console.log("📦 approvals:", approvals);

  const result =
    approvals
      .filter((a) => a.authority || a.approvalNumber)
      .map(
        (a) =>
          `${a.authority || "Unknown"} — ${
            a.approvalNumber || "N/A"
          } (${a.approvalDate || "undated"})`,
      )
      .join("; ") || "None recorded";

  //console.log("✅ Approval summary generated");

  return result;
};

// ==============================
// BUILD TYPE-SPECIFIC DETAILS
// ==============================

// Build additional compliance details based on product type
const buildTypeDetails = (type, cd) => {
 // console.log("🟡 buildTypeDetails() called");
 // console.log("📦 Product type:", type);

  const map = {
    medical_device: `
Clinical Validation Done: ${cd.medicalDevice?.clinicalValidationDone ? "Yes" : "No"}
Sterilization Method:     ${cd.medicalDevice?.sterilizationMethod || "N/A"}
Biocompatibility Tested:  ${cd.medicalDevice?.biocompatibilityTested ? "Yes" : "No"}
Post-Market Surveillance: ${cd.medicalDevice?.postMarketSurveillance ? "Yes" : "No"}
UDI Assigned:             ${cd.medicalDevice?.udiAssigned ? "Yes" : "No"}`,

    drug: `
Clinical Trial Phase: ${cd.drug?.clinicalTrialPhase || "N/A"}
GMP Certified:        ${cd.drug?.gmpCertified ? "Yes" : "No"}
Formulation Type:     ${cd.drug?.formulationType || "N/A"}
Active Ingredient:    ${cd.drug?.activeIngredient || "N/A"}
Shelf Life (months):  ${cd.drug?.shelfLifeMonths || "N/A"}
Cold Chain Required:  ${cd.drug?.coldChainRequired ? "Yes" : "No"}`,

    software: `
Software Version:         ${cd.software?.softwareVersion || "N/A"}
SDLC Methodology:         ${cd.software?.sdlcMethodology || "N/A"}
Penetration Testing Done: ${cd.software?.penetrationTestingDone ? "Yes" : "No"}
Last Pen Test Date:       ${cd.software?.lastPenTestDate || "N/A"}
Uptime SLA:               ${cd.software?.uptimeSlaPercent ? cd.software.uptimeSlaPercent + "%" : "N/A"}
Disaster Recovery Plan:   ${cd.software?.disasterRecoveryPlan ? "Yes" : "No"}
Change Management:        ${cd.software?.changeManagementProcess ? "Yes" : "No"}`,

    ai_system: `
AI Model Validated:      ${cd.aiSystem?.aiModelValidated ? "Yes" : "No"}
Model Version:           ${cd.aiSystem?.modelVersion || "N/A"}
Training Data Documented:${cd.aiSystem?.trainingDataDocumented ? "Yes" : "No"}
Bias Testing Done:       ${cd.aiSystem?.biasTestingDone ? "Yes" : "No"}
Explainability Method:   ${cd.aiSystem?.explainabilityMethod || "N/A"}
Human Oversight Enabled: ${cd.aiSystem?.humanOversightEnabled ? "Yes" : "No"}
Model Drift Monitoring:  ${cd.aiSystem?.modelDriftMonitoring ? "Yes" : "No"}
EU AI Act Risk Level:    ${cd.aiSystem?.euAiActRiskLevel || "N/A"}`,

    diagonistic: `
Sensitivity:          ${cd.diagnostic?.sensitivityPercent ? cd.diagnostic.sensitivityPercent + "%" : "N/A"}
Specificity:          ${cd.diagnostic?.specificityPercent ? cd.diagnostic.specificityPercent + "%" : "N/A"}
Lab Accredited:       ${cd.diagnostic?.labAccredited ? "Yes" : "No"}
Accreditation Body:   ${cd.diagnostic?.accreditationBody || "N/A"}
Specimen Type:        ${cd.diagnostic?.specimenType || "N/A"}
Turnaround (hours):   ${cd.diagnostic?.turnaroundTimeHours || "N/A"}`,
  };

 // console.log("✅ Type-specific details generated");

  return map[type] || "";
};

// ==============================
// BUILD PRODUCT TEXT
// ==============================

const buildProductText = (product) => {
  //console.log("🟡 buildProductText() called");
  //console.log("📦 Product:", product.productName);

  const cd = product.complianceDetails || {};

  // Common compliance fields
  // Convert product data into rich semantic text
  // This text will later be embedded into vectors for similarity search
  const common = `
Risk Assessment Performed:   ${cd.riskAssessmentPerformed ? "Yes" : "No"}
Risk Assessment Methodology: ${cd.riskAssessmentMethodology || "N/A"}
Risk Mitigation Summary:     ${cd.riskMitigationSummary || "N/A"}
Encryption at Rest:          ${cd.encryptionAtRest ? "Yes" : "No"}
Encryption in Transit:       ${cd.encryptionInTransit ? "Yes" : "No"}
HIPAA Compliant:             ${cd.hipaaCompliant ? "Yes" : "No"}
GDPR Compliant:              ${cd.gdprCompliant ? "Yes" : "No"}
Data Retention Policy:       ${cd.dataRetentionPolicy || "N/A"}
Audit Logging Enabled:       ${cd.auditLoggingEnabled ? "Yes" : "No"}
Log Retention Days:          ${cd.logRetentionDays || "N/A"}
ISO Standard:                ${cd.isoStandard || "N/A"}
Technical Notes:             ${cd.technicalNotes || "N/A"}`;

  const result = `
Product Name:        ${product.productName}
Product Code:        ${product.productCode || "N/A"}
Type:                ${product.productType || "N/A"}
Description:         ${product.description || "N/A"}
Intended Use:        ${product.regulatory?.intendedUse || "N/A"}
Risk Category:       ${product.regulatory?.riskCategory || "N/A"}
Device Class:        ${product.regulatory?.deviceClass || "N/A"}
Markets:             ${(product.regulatory?.market || []).join(", ") || "N/A"}
Compliance Status:   ${product.complianceStatus || "N/A"}
Approvals:           ${buildApprovalsSummary(product.regulatory?.approvals)}
${common}
${buildTypeDetails(product.productType, cd)}
`.trim();

 // console.log("✅ Product semantic text generated");

  return result;
};

// ==============================
// BUILD PROMPT
// ==============================

// Build final AI prompt
const bulidPrompt = (productText, relevantControls) => {
 // console.log("🟡 bulidPrompt() called");
 // console.log("📦 Controls count:", relevantControls.length);

  return `
You are a senior regulatory compliance analyst with expertise in medical devices, software, AI systems, and pharmaceutical products.

Assess how well the product satisfies each compliance control. Base your assessment ONLY on the information provided.

SCORING RULES:
- "pass"           → Product clearly satisfies this control.
- "partial"        → Partially satisfies, or insufficient info but no clear violation. Default to this when uncertain.
- "fail"           → Clear evidence the product does NOT meet this control.
- "not_applicable" → Control clearly does not apply to this product type.

CALIBRATION:
- Missing field ≠ failure. Use "partial" when data is absent but no violation is evident.
- Only use "fail" when documented properties directly contradict the control.
- Every reason must cite specific product attributes. 1–2 sentences max.

PRODUCT:
${productText}

CONTROLS (${relevantControls.length} total):
${JSON.stringify(relevantControls, null, 2)}

Return ONLY valid JSON, no markdown fences:
{
  "summary": "2–3 sentence overall assessment",
  "overallRisk": "low | medium | high | critical",
  "recommendations": ["actionable item 1", "actionable item 2"],
  "controls": [
    {
      "controlId": "<exact controlId>",
      "title": "<exact title>",
      "status": "pass | partial | fail | not_applicable",
      "reason": "1–2 sentences"
    }
  ],
  "reportMarkdown": "# Compliance Report\\n..."
}
`.trim();
};

// ==============================
// GET RELEVANT CONTROLS
// ==============================

const getreleventControls = (framework, product, searchResults) => {
  //console.log("🟡 getreleventControls() called");

  const normalize = (id) => String(id).trim().toUpperCase();

  // Base controls already stored inside framework
  const frameworkControls = framework.controls || [];

  //console.log("📦 Framework controls:", frameworkControls.length);

  // Controls retrieved from vector similarity search
  // Filter controls by matching product type
  const vectorControls = (searchResults || [])
    .filter(
      (r) =>
        !r.payload.productTypes?.length ||
        r.payload.productTypes.includes(product.productType),
    )
    .map((r) => ({
      controlId: r.payload.controlId,
      title: r.payload.controlTitle,
      text: r.payload.text,
      mandatory: r.payload.isMandatory,
      riskLevel: r.payload.riskLevel,
      weight: Number(r.payload.weight || 10),
    }));

 // console.log("📦 Vector controls:", vectorControls.length);

  // Merge framework controls + vector controls
  // Deduplicate controls using controlId
  const merged = new Map();

  [...frameworkControls, ...vectorControls].forEach((c) => {
    if (!c.controlledId) {
      console.log("⚠️ Missing controlId:", c);
      return;
    }

    merged.set(normalize(c.controlledId), c);
  });

  const result = Array.from(merged.values());

  //console.log("✅ Final relevant controls:", result.length);

  return result;
};

// ==============================
// PARSE AI RESPONSE
// ==============================

// Parse AI response safely into JSON object
const parseAiResponse = (raw) => {
  console.log("🟡 parseAiResponse() called");

  try {
    const parsed = JSON.parse(raw);

   // console.log("✅ AI response parsed successfully");

    return parsed;
  } catch {
  //  console.log("⚠️ Initial parse failed, trying cleanup");

    const cleaned = raw.replace(/```json|```/g, "").trim();

   // console.log("🧹 Cleaned AI response");

    return JSON.parse(cleaned);
  }
};

// ==============================
// NORMALIZE CONTROLS
// ==============================

// Normalize AI control response into consistent structure
const normalizeControls = (controls) => {
  console.log("🟡 normalizeControls() called");

  const valid = ["pass", "partial", "fail", "not_applicable"];

  const result = controls.map((c) => {
    const status = valid.includes(c.status?.toLowerCase())
      ? c.status.toLowerCase()
      : "partial";

    return {
      controlId: String(c.controlId || ""),
      title: String(c.title || ""),
      status,
      score: STATUS_SCORES[status] ?? 0.7,
      reason: String(c.reason || ""),
    };
  });

  console.log("✅ Controls normalized");

  return result;
};

// ==============================
// WEIGHTED COMPLIANCE SCORE
// ==============================

const calcWeightedScore = (normalizedControls, relevantControls) => {
 // console.log("🟡 calcWeightedScore() called");

  // normalizedControls => controls returned by AI after normalization
  // relevantControls => original controls from framework + qdrant

  const normalize = (id) => String(id).trim().toUpperCase();

  let totalWeight = 0;
  let weightedScore = 0;

  normalizedControls.forEach((ac) => {
    const matched = relevantControls.find(
      (c) => normalize(c.controlId) === normalize(ac.controlId),
    );

    const baseWeight = Number(matched?.weight || 10);

    // Mandatory controls get higher importance
    const weight = matched?.mandatory ? baseWeight * 2 : baseWeight;

  // //  console.log("📦 Calculating control score:", {
  //     controlId: ac.controlId,
  //     status: ac.status,
  //     score: ac.score,
  //     weight,
  // //  });

    totalWeight += weight;
    weightedScore += ac.score * weight;
  });

  const finalScore =
    totalWeight > 0
      ? Math.round((weightedScore / totalWeight) * 100)
      : 0;

  console.log("✅ Final weighted score:", finalScore);

  return finalScore;
};

// ==============================
// BREAKDOWN SUMMARY
// ==============================

// Build compliance status breakdown summary
const calcBreakdown = (controls) => {
  //console.log("🟡 calcBreakdown() called");

  const result = {
    total: controls.length,
    passed: controls.filter((c) => c.status === "pass").length,
    partial: controls.filter((c) => c.status === "partial").length,
    failed: controls.filter((c) => c.status === "fail").length,
    notApplicable: controls.filter(
      (c) => c.status === "not_applicable",
    ).length,
  };

  console.log("✅ Breakdown summary generated");

  return result;
};

// ==============================
// ANALYZE COMPLIANCE
// ==============================

export const analyzeComplince = async (req, res, next) => {
  //console.log("🚀 analyzeComplince() started");

  try {
    const { productId, frameworkId } = req.body;

    console.log("📦 Request body:", req.body);

    if (!productId || !frameworkId) {
      console.log("❌ Missing required IDs");

      return res.status(400).json({
        message: "productId and frameworkId are required",
      });
    }

    // Fetch product from MongoDB
   // console.log("🟡 Fetching product");

    const product = await Product.findById(productId);

    console.log("✅ Product fetched:", product?._id);

    // Fetch framework from MongoDB
   // console.log("🟡 Fetching framework");

    const framework = await Framework.findById(frameworkId);

    console.log("✅ Framework fetched:", framework?._id);

    if (!product) {
    //  console.log("❌ Product not found");

      return res.status(404).json({ error: "Product not found" });
    }

    if (!framework) {
     // console.log("❌ Framework not found");

      return res.status(404).json({ error: "Framework not found" });
    }

    // Generate semantic product description text
    const productText = buildProductText(product);

    // Generate vector embedding for semantic similarity search
   // console.log("🟡 Generating embeddings");

    const productVector = await genrateEmbedding(productText);

    //console.log("✅ Embedding generated");
    //console.log("📦 Embedding size:", productVector?.length);

    // Search Qdrant for similar framework controls
    // Filter only controls belonging to selected framework
   // console.log("🟡 Searching Qdrant");

    const searchResults = await qdrantClient.search("frameworks", {
      vector: productVector,
      limit: 5, // Top 5 most relevant controls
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

    //console.log("✅ Qdrant search completed");
    //console.log("📦 Search results:", searchResults);

    // Get final relevant controls
    const relevantControls = getreleventControls(
      framework,
      product,
      searchResults,
    );

    if (!relevantControls.length) {
      console.log("❌ No relevant controls found");

      return res.status(400).json({
        error:
          "No relevant controls found for this product type and framework.",
      });
    }

    // Generate AI prompt
    const prompt = bulidPrompt(productText, relevantControls);

    // Generate compliance report using GROQ
 //   console.log("🟡 Sending request to GROQ");

    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      temperature: 0.15,
      max_tokens: 4096,
      response_format: { type: "json_object" },
    });

    // console.log("✅ GROQ response received");

    // console.log(
    //   "📦 Raw AI response:",
    //   chatCompletion.choices[0].message.content,
    // );

    let parsedReport;

    try {
      // Parse raw AI JSON safely
      parsedReport = parseAiResponse(
        chatCompletion.choices[0].message.content,
      );
    } catch (error) {
      console.log("❌ Invalid JSON returned by AI");
      console.log(error);

      return res.status(500).json({
        error: "Invalid JSON returned by AI",
      });
    }

    // Ensure controls array exists
    if (!Array.isArray(parsedReport.controls)) {
      console.log("❌ Controls array missing in AI response");

      return res.status(500).json({
        error: "Invalid AI response — controls array missing",
      });
    }

    // Normalize AI controls
    const normalizedControls = normalizeControls(
      parsedReport.controls,
    );

    const normalizedRecommendations = (
      parsedReport.recommendations || []
    ).map(String);

    // Calculate final weighted compliance score
    const finalScore = calcWeightedScore(
      normalizedControls,
      relevantControls,
    );

    // Generate status breakdown
    const breakdown = calcBreakdown(normalizedControls);

    // Save report into MongoDB
    //console.log("🟡 Saving report");

    const savedReport = await Report.create({
      product: productId,
      framework: frameworkId,
      summary: parsedReport.summary || "",
      recommendations: normalizedRecommendations,
      analysis: normalizedControls,
      reportMarkdown: parsedReport.reportMarkdown || "",
      complianceScore: finalScore,
      createdBy: req.user.id,
    });

    //console.log("✅ Report saved");
    //console.log("📦 Report ID:", savedReport._id);

    return res.status(200).json({
      message: "Compliance Report Generated Successfully",
      data: {
        reportId: savedReport._id,
        product: product.productName,
        framework: framework.name,
        summary: parsedReport.summary,
        overallRisk: parsedReport.overallRisk || "medium",
        recommendations: normalizedRecommendations,
        analysis: normalizedControls,
        breakdown,
        reportMarkdown: parsedReport.reportMarkdown,
        complianceScore: finalScore,
      },
    });
  } catch (error) {
    console.error("❌ Compliance Analysis Error Details:", error);

    return res.status(500).json({
      message: "Failed to analyze compliance",
      details: error.response?.data || error.data || "No additional details",
    });
  }
};

// ==============================
// GET REPORTS
// ==============================

export const getReports = async (req, res, next) => {
  //console.log("🚀 getReports() called");

  try {
    const reports = await Report.find({ createdBy: req.user.id })
      .populate("product", "productName")
      .populate("framework", "name shortcode")
      .sort({ createdAt: -1 });

    console.log("✅ Reports fetched:", reports.length);

    return res.status(200).json({
      data: reports,
    });
  } catch (error) {
   // console.log("❌ Failed to fetch reports");
    console.log(error);

    return res.status(500).json({
      message: "Failed to fetch reports",
      error: error.message,
    });
  }
};

// ==============================
// GET SINGLE REPORT
// ==============================

export const getSingleReport = async (req, res) => {
  //console.log("🚀 getSingleReport() called");

  try {
   // console.log("📦 Report ID:", req.params.id);

    const report = await Report.findById(req.params.id)
      .populate("product", "productName productType")
      .populate("framework", "name shortCode");

    if (!report) {
      console.log("❌ Report not found");

      return res.status(404).json({ error: "Report not found" });
    }

    console.log("✅ Report fetched successfully");

    return res.status(200).json({ data: report });
  } catch (error) {
    console.log("❌ Failed to fetch single report");
    console.log(error);

    return res.status(500).json({
      error: "Failed to fetch report",
    });
  }
};

