import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// 🔐 inject token automatiquement
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

export const getAlerts = () => API.get("/alerts");
export const getLots = () => API.get("/lots");
export const getSensors = () => API.get("/sensors");

export default API;