import * as productService from "../services/product.service.js";


export const createProduct=async(req,res)=>{
        const product =await productService.createProduct(req.body);
        res.status(201).json(product);
    };
export const getProducts=async(req,res)=>{
    const products = await productService.getAllproducts(); 
    res.status(200).json(products);
    };