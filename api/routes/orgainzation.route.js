import express from 'express';
import { createorganiztion, getAllCompanines } from '../controller/organiztion.controller.js';
import { protect } from '../Middleware/auth.middleware.js';
const router = express.Router();
router.post("/create",protect, createorganiztion);
router.get("/show", getAllCompanines)
export default router