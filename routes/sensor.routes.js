import express from 'express';
import Sensor from '../src/models/Sensor.js';
const router=express.Router();
router.get('/',async(req,res)=>{
    try{
        const sensors=await Sensor.find();
        res.json(sensors);
    }catch(err){
        res.status(500).json({message:err.message});
    }
})
router.post("/",async(req,res)=>{
    try{
        const{type,lotId,isActive}=req.body;
        const sensor=new Sensor({
            type,lotId,isActive
        });
        const savedSensor=await sensor.save();
        res.status(201).json(savedSensor);
    }catch(err){
        res.status(500).json({
            message:err.message
        })
    }
})
export default router;
