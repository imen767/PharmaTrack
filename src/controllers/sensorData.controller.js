import * as sensorDataService from "../services/sensorData.service.js";
export const createSensorData=async(req,res)=>{
    const sensorData =await sensorDataService.createSensorData(req.body);
    res.status(201).json(sensorData)
};
export const getSensorDatas=async(req,res)=>{
    const sensorDatas=await sensorDataService.getAllSensorDatas();
    res.status(200).json(sensorDatas);
};