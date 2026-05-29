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

    // Helper to parse booleans from FormData strings
    // ======================
    //bcz formdata send data in strings so true => "true" beocme string 
    // 23 => "23" strng 
    const bool = (val) => val === "true" || val === true;
    const num = (val) =>
      val !== undefined && val !== "" ? Number(val) : undefined;
    const cd = req.body; // take the complince detail data from req.body

    // complince Details
    const complianceDetails = {
      // ── Common ──────────────────────────────────────
      riskAssessmentPerformed: bool(cd.riskAssessmentPerformed),
      riskAssessmentMethodology: cd.riskAssessmentMethodology,
      riskMitigationSummary: cd.riskMitigationSummary,
      encryptionAtRest: bool(cd.encryptionAtRest),
      encryptionInTransit: bool(cd.encryptionInTransit),
      hipaaCompliant: bool(cd.hipaaCompliant),
      gdprCompliant: bool(cd.gdprCompliant),
      dataRetentionPolicy: cd.dataRetentionPolicy,
      auditLoggingEnabled: bool(cd.auditLoggingEnabled),
      logRetentionDays: num(cd.logRetentionDays),
      isoStandard: cd.isoStandard,
      technicalNotes: cd.technicalNotes,

      // ── Medical Device ───────────────────────────────
      medicalDevice: {
        clinicalValidationDone: bool(cd.clinicalValidationDone),
        sterilizationMethod: cd.sterilizationMethod,
        biocompatibilityTested: bool(cd.biocompatibilityTested),
        postMarketSurveillance: bool(cd.postMarketSurveillance),
        udiAssigned: bool(cd.udiAssigned),
      },

      // ── Drug ─────────────────────────────────────────
      drug: {
        clinicalTrialPhase: cd.clinicalTrialPhase,
        gmpCertified: bool(cd.gmpCertified),
        formulationType: cd.formulationType,
        activeIngredient: cd.activeIngredient,
        shelfLifeMonths: num(cd.shelfLifeMonths),
        coldChainRequired: bool(cd.coldChainRequired),
      },

      // ── Software ─────────────────────────────────────
      software: {
        softwareVersion: cd.softwareVersion,
        sdlcMethodology: cd.sdlcMethodology,
        penetrationTestingDone: bool(cd.penetrationTestingDone),
        lastPenTestDate: cd.lastPenTestDate || undefined,
        uptimeSlaPercent: num(cd.uptimeSlaPercent),
        disasterRecoveryPlan: bool(cd.disasterRecoveryPlan),
        changeManagementProcess: bool(cd.changeManagementProcess),
      },

      // ── AI System ────────────────────────────────────
      aiSystem: {
        aiModelValidated: bool(cd.aiModelValidated),
        modelVersion: cd.modelVersion,
        trainingDataDocumented: bool(cd.trainingDataDocumented),
        biasTestingDone: bool(cd.biasTestingDone),
        explainabilityMethod: cd.explainabilityMethod,
        humanOversightEnabled: bool(cd.humanOversightEnabled),
        modelDriftMonitoring: bool(cd.modelDriftMonitoring),
        euAiActRiskLevel: cd.euAiActRiskLevel || "",
      },

      // ── Diagnostic ───────────────────────────────────
      diagnostic: {
        sensitivityPercent: num(cd.sensitivityPercent),
        specificityPercent: num(cd.specificityPercent),
        labAccredited: bool(cd.labAccredited),
        accreditationBody: cd.accreditationBody,
        specimenType: cd.specimenType,
        turnaroundTimeHours: num(cd.turnaroundTimeHours),
      },
    };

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
      complianceDetails
    });
console.log("SAVED DOC:", productset);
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

export const getProductByCompany = async (req, res, next) => {
  console.log("api hit")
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
    console.log(error);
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
