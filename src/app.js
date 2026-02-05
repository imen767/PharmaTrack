// src/app.js
// Configure uniquement l'application Express

const express = require("express");
const cors = require("cors");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Route de test
app.get("/", (req, res) => {
  res.send("Pharma Traceability Backend Running");
});

module.exports = app;
