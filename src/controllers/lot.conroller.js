import * as lotService from "../services/lot.service.js";
export const createLot=async(req,res)=>{
    const lot =await lotService.createLot(req.body);
    res.status(201).json(lot)
};
export const getLots=async(req,res)=>{
    const lots=await lotService.getAllLots();
    res.status(200).json(lots);
};