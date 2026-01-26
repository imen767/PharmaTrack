import express from 'express';
import SensorData from '../src/models/SensorData.js';
const router=express.Router();
router.get('/',async(req,res)=>{
    try{
        const sensorDatas=await SensorData.find();
        res.json(sensorDatas);
    }catch(err){
        res.status(500).json({message:err.message})
    }
});
router.post('/',async(req,res)=>{
    try{
        const{SensorId,temperature,humidity,light,latitude,longitude}=req.body;
        const sensorData=new SensorData({SensorId,temperature,humidity,light,latitude,longitude});
        const savedSensorData=await sensorData.save();
    }catch(err){
        res.status(500).json({message:err.message});
    }
})
export default router;
