import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {
  createSensorData,
  getSensorDatas,
  getSensorData,
  updateSensorDataController,
  deleteSensorDataController
}from "../src/controllers/sensorData.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createSensorData);
router.get('/', authMiddleware,getSensorDatas);
router.get('/:id', authMiddleware,getSensorData);
router.put('/:id', authMiddleware,updateSensorDataController);
router.delete('/:id', authMiddleware,deleteSensorDataController);
export default router;
