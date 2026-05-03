const express = require("express");
const router  = express.Router();
const { getSensorHistory, getGpsHistory } = require("../controllers/sensorController");

router.get("/:commandeId/sensors", getSensorHistory);
router.get("/:commandeId/gps",     getGpsHistory);

module.exports = router;
