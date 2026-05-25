import express from "express";
import { getuser, logout, siginup } from "../controller/auth.controller.js";
import { signin } from "../controller/auth.controller.js";
import { protect } from "../Middleware/auth.middleware.js";
const router = express.Router();
router.post("/signup",siginup);
//sigon
router.post("/signin",signin);
//get user 
router.get("/getme",protect, getuser);
//logout 
router.post("/logout", logout);
export default  router