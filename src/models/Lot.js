import mongoose from "mongoose";
const LotSchema=new mongoose.Schema({
    productId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Product",
        required:true
    },
    batchNumber:{
        type:String,
        required:true
    },
    status:{
        type:String,
        enum:["EN_TRANSPORT","LIVRE"],
        default:"EN_TRANSPORT"
    },
    createdAt:{
        type:Date,
        default:Date.now
    }


});
const Lot = mongoose.model("Lot", LotSchema);

export default Lot;
