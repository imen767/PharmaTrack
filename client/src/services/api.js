//axios nous permet de faire des requetes HTTP
//sans axios le frontend ne peut pas communiquer avec le backend
import axios from 'axios';
//on cree une instance API tous lre requetes cree  vont automatiquement vers cette url
const API = axios.create({
    baseURL: 'http://localhost:5000',
});
//interceptor est une fonction qui s'execute avant chaque  HTTP
API.interceptors.request.use((req) => {
    //on ajoute le token a chaque requete
    const token = localStorage.getItem('token');
    if (token) {
        req.headers.Authorization = `Bearer ${token}`;
    }
    return req;
});
export default API;


