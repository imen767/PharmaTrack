import Product from "../models/Product.js";
export const createProduct=(data)=>{
    return Product.create(data);
};
export const getAllproducts=()=>{
    return Product.find();
};