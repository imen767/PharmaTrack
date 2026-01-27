import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {createSensor,getSensors}from "../src/controllers/sensor.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createSensor);
router.get('/', authMiddleware,getSensors);
export default router;
