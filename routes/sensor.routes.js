import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {
  createSensor,
  getSensors,
  getSensor,
  updateSensorController,
  deleteSensorController
}from "../src/controllers/sensor.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createSensor);
router.get('/', authMiddleware,getSensors);
router.get('/:id', authMiddleware,getSensor);
router.put('/:id', authMiddleware,updateSensorController);
router.get('/:id', authMiddleware,deleteSensorController);
export default router;
