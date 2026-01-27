import Lot from "../models/Lot.js";
export const createLot=(data)=>{
    return Lot.createLot(data);
};
 

// CREATE a lot
export const getAllLots=()=>{
    return  Lot.find();
};