const express = require("express");
const router = express.Router();
const { createData } = require("../controllers/donneeCapteurController");
router.post("/", createData);
module.exports=router;

