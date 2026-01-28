const express = require("express");
const router = express.Router();
const {
  createLot,
  getLots
} = require("../controllers/lotController");

router.post("/", createLot);
router.get("/", getLots);

module.exports = router;
