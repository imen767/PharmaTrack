import * as sensorService from "../services/sensor.service.js";
export const createSensor=async(req,res)=>{
    const sensor =await sensorService.createSensor(req.body);
    res.status(201).json(sensor)
};
export const getSensors=async(req,res)=>{
    const sensors=await sensorService.getAllSensors();
    res.status(200).json(sensors);
};