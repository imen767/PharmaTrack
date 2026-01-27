import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {
  createLot,
  getLots,
  getLot,
  updateLotController,
  deleteLotController
}from "../src/controllers/lot.conroller.js";
const router=express.Router();
router.post("/",authMiddleware,createLot);
router.get('/', authMiddleware,getLots);
router.get('/:id', authMiddleware,getLot);
router.put('/;id', authMiddleware,updateLotController);
router.get('/:id', authMiddleware,deleteLotController);
export default router;