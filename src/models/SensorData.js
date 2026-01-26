import mongoose from "mongoose";
const SensorDataSchema=new mongoose.Schema({
    SensorId:{
        type:String,
        required:true
    },
    temperature:Number,
    humidity:Number,
    light:Number,
    latitude:Number,
    longitude:Number,
    timestamp:{
        type:Date,
        default:Date.now
    }
});
const SensorData=mongoose.model("SensorData",SensorDataSchema)
export default SensorData;
