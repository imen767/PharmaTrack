import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {
  createAlert,
  getAlerts,
  getAlert,
  updateAlertController,
  deleteAlertController
}from "../src/controllers/alert.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createAlert);
router.get('/', authMiddleware,getAlerts);
router.get('/:id', authMiddleware,getAlert);
router.put('/:id', authMiddleware,updateAlertController);
router.delete('/:id', authMiddleware,deleteAlertController);
export default router;