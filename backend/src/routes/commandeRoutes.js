const express = require("express");
const router = express.Router();
const requireAuth = require("../middlewares/requireAuth");
const roleAuth = require("../middlewares/roleAuth");
const {
  createCommande,
  getCommandes,
  updateStatus,
} = require("../controllers/commandeController");

router.post("/", requireAuth, roleAuth(["ADMIN"]), createCommande);
router.get("/", requireAuth, getCommandes);
router.patch("/:id/status", requireAuth, updateStatus);

module.exports = router;