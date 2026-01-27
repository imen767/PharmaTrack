import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {createAlert,getAlerts}from "../src/controllers/alert.controller.js";
const router=express.Router();
router.post("/",authMiddleware,createAlert);
router.get('/', authMiddleware,getAlerts);
export default router;