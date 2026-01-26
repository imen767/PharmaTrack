import mongoose from "mongoose";
const SensorSchema=new mongoose.Schema({
    type:{
        type:String,
        enum:["TEMPERATURE","HUMIDITY","GPS","LIGHGT"],
        required:true

    },
    lotId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Lot",
        required:true
    },
    isActive:{
        type:Boolean,
        default:true
    }
});
const Sensor=mongoose.model("Sensor",SensorSchema);
export default Sensor;