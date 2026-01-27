import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import {
  createProduct,
  getProducts,
  getProduct,
  updateProductController,
  deleteProductController
}from "../src/controllers/product.controller.js";

const router=express.Router();
router.post("/",authMiddleware,createProduct);
router.get('/', authMiddleware,getProducts);
router.get('/:id',authMiddleware,getProduct);
router.put('/:id',authMiddleware,updateProductController);
router.delete('/:id',authMiddleware,deleteProductController);
export default router;