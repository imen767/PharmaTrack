import Seuil from "../models/Seuil.js";
export const createSeuil=(data)=>{
    return Seuil.create(data);
};
export const getAllSeuils=()=>{
    return Seuil.find();
};