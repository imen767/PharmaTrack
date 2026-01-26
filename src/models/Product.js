import mongoose from "mongoose";
const ProductSchema=new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    description:{
        type:String
    },
    minTemp:{
        type:Number,
        required:true
    },
    maxTemp:{
        type:Number,
        required:true
    },
    minHumidity:{
        type:Number,
        required:true
    },
    maxHumidity:{
        type:Number,
        required:true
    },
    createdAt:{
        type:Date,
        default:Date.now
    }
});
const Product = mongoose.model("Product", ProductSchema);

export default Product;
