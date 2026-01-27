import SensorData from "../models/SensorData.js";
export const createSensorData=(data)=>{
    return SensorData.createSensorData(data);
};
 

// CREATE a lot
export const getAllSensorDatas=()=>{
    return  SensorData.find();
};