import express from "express";
import { IsAdmin, protect } from "../Middleware/auth.middleware.js";
import { createFramework, getFramework, syncFrameworkToVectorDB } from "../controller/framework.controller.js";
const router = express.Router();
router.post("/create", protect, IsAdmin, createFramework);
router.get("/get", getFramework);
router.post("/sync-vectorDB", protect, IsAdmin, syncFrameworkToVectorDB)
export default router;