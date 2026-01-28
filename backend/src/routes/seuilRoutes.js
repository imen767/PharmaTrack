const express = require("express");
const router = express.Router();
const { createSeuil } = require("../controllers/seuilController");

router.post("/", createSeuil);

module.exports = router;
