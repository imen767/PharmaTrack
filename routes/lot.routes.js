import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {createLot,getLots}from "../src/controllers/lot.conroller.js";
const router=express.Router();
router.post("/",authMiddleware,createLot);
router.get('/', authMiddleware,getLots);
export default router;