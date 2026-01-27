import Alert from "../models/Alert.js";
export const createAlert=(data)=>{
    return Alert.createAlert(data);
};
 

// CREATE a lot
export const getAllAlerts=()=>{
    return  Alert.find();
};