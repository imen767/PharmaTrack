import  mongoose from"mongoose";
const AlertSchema=new mongoose.Schema({
    lotId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Lot",
        required:true
    },
    type:{
        type:String,
        enum:["TEMPERATURE","HUMIDITY","LIGHT"],
        required:true
    },
    value:{
        type:Number,
        required:true
    },
    threshold:{
        type:Number,
        required:true
    },
    createdAt:{
        type:Date,
        default:Date.now
    }
});
const Alert=mongoose.model("Alert",AlertSchema);
export default Alert;