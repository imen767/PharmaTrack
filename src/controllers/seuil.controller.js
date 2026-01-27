import * as seuilService from "../services/seuil.service.js";
export const createSeuil=async(req,res)=>{
    const seuil=await seuilService.createSeuil(req.body);
    res.status(201).json(seuil);
};
export const getSeuils=async(req,res)=>{
    const seuils=await seuilService.getAllSeuils();
    res.status(200).json(seuils);
};