import express from 'express';
import Product from "../src/models/Product.js"
const router=express.Router();
router.post("/",async(req,res)=>{
    try{
        const{name,description,minTemp,maxTemp,minHumidity,maxHumidity}=req.body;
        const product =new Product({name,description,minTemp,maxTemp,minHumidity,maxHumidity});
        const savedProduct=await product.save();
        res.status(201).json(savedProduct);
    }catch(error){
        res.status(500).json({message:error.message});

    }
});

router.get('/', async (req, res) => {
  try {
    const products = await Product.find(); 
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


export default router;