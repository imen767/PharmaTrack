const express = require("express");
const router = express.Router();
const walletAuthController = require("../controllers/walletAuth.controller");

router.post("/wallet", walletAuthController.walletAuth);

module.exports = router;
