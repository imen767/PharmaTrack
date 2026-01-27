import mongoose from "mongoose";
const SensorDataSchema=new mongoose.Schema({
    sensor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Sensor",
        required: true
    },
    value: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    timestamp:{
        type:Date,
        default:Date.now
    }
});
const SensorData=mongoose.model("SensorData",SensorDataSchema)
export default SensorData;
