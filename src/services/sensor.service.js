import Sensor from "../models/Sensor.js";
export const createSensor=(data)=>{
    return Sensor.createSensor(data);
};
 

// CREATE a lot
export const getAllSensors=()=>{
    return  Sensor.find();
};