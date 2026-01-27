import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import {
  createSeuil,
  getSeuils,
  getSeuil,
  updateSeuilController,
  deleteSeuilController
} from "../src/controllers/seuil.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createSeuil);
router.get("/",authMiddleware,getSeuils);
router.get("/:id",authMiddleware,getSeuil);
router.put("/:id",authMiddleware,updateSeuilController);
router.delete("/:id",authMiddleware,deleteSeuilController);
export default router;