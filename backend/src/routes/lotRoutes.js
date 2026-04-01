const express = require("express");
const router = express.Router();

const requireAuth = require("../middlewares/requireAuth");
const roleAuth = require("../middlewares/roleAuth");

const {
  createLot,
  getLots
} = require("../controllers/lotController");

router.post(
  "/",
  requireAuth,
  roleAuth([ "ADMIN"]),
  createLot
);

router.get(
  "/",
  requireAuth,
  getLots
);

module.exports = router;