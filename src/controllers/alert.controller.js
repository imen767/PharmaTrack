import * as alertService from "../services/alert.service.js";
export const createAlert=async(req,res)=>{
    const alert =await alertService.createAlert(req.body);
    res.status(201).json(alert)
};
export const getAlerts=async(req,res)=>{
    const alerts=await alertService.getAllalerts();
    res.status(200).json(alerts);
};