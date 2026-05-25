import express from "express";
import { analyzeComplince, getReports  } from "../controller/complince-controller.js";
import { protect } from "../Middleware/auth.middleware.js";
const complinceRouter = express.Router();
complinceRouter.post("/analyze", protect, analyzeComplince);
complinceRouter.get("/get-reports", protect, getReports);
export default complinceRouter;
