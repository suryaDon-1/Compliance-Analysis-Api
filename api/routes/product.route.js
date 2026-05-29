import express from "express";
import { createProduct, getAllProducts, getProductByCompany } from "../controller/product.controller.js";
import upload from "../Middleware/multer.js";
import { IsUser, protect } from "../Middleware/auth.middleware.js";
const router = express.Router();
router.post("/create",protect , IsUser,upload.array("images",5),createProduct);
router.get("/getbycompany/:companyId", protect, IsUser, getProductByCompany);
router.get("/getAllproducts", getAllProducts)
export default router