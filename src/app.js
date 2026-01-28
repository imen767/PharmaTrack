//app.js cree et configure l'application express
//il ne lance pas le serveur
const express = require('express');
const cors = require('cors');

const app=express();
app.use(cors());
//permet a express de parser le json dans le body des requetes
//permet de lire les donnees json envoyees par le client
app.use(express.json());

app.get('/',(req,res)=>{
    res.send('Pharma Traceability Backend Running');
});
 module.exports =app;
