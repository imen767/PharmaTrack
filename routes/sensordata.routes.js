import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {createSensorData,getSensorDatas}from "../src/controllers/sensorData.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createSensorData);
router.get('/', authMiddleware,getSensorDatas);
export default router;
