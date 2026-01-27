import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import { createSeuil,getSeuils } from "../src/controllers/seuil.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createSeuil);
router.get("/",authMiddleware,getSeuils);
export default router;