const express = require("express");
const router = express.Router();
const { getTransporters } = require("../controllers/transportersController");

// Route pour récupérer les transporteurs
router.get("/transporters", getTransporters);

module.exports = router;