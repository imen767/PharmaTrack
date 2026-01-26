import express from 'express';
import Alert from '../src/models/Alert.js';
const router=express.Router();
router.get("/",async(req,res)=>{
    try{
        const alerts=await Alert.find();
        res.json(alerts);

    }catch(err){
        res.status(500).json({message:err.message})
    }
});
router.post("/",async(req,res)=>{
    try{
        const {lotId,type,value,threshold}=req.body;
        const alert=new Alert(lotId,type,value,threshold);
        const savedAlert=await alert.save();
        res.status(201).json(savedAlert);
    }catch(err){
        res.status(500).json({message:err.message})
    }
})
export default router;
