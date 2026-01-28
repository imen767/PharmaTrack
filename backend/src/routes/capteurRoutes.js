const express = require("express");
const router = express.Router();
const { createCapteur } = require("../controllers/capteurController");

router.post("/", createCapteur);

module.exports = router;
