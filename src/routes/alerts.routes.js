const express = require("express");
const router = express.Router();
const Alert = require("../models/Alert");

// GET toutes les alertes confirmées
router.get("/", async (req, res) => {
  try {
    const alerts = await Alert.find();
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST sauvegarder une alerte confirmée
router.post("/", async (req, res) => {
  try {
    const { alertKey, commandId, type, value, threshold, confirmedBy, txHash } =
      req.body;

    // Vérifier doublon
    const existing = await Alert.findOne({ alertKey });
    if (existing) {
      return res.json(existing);
    }

    const alert = new Alert({
      alertKey,
      commandId,
      type,
      value,
      threshold,
      confirmedBy,
      txHash,
    });

    await alert.save();
    res.status(201).json(alert);
  } catch (err) {
    if (err.code === 11000) {
      const existing = await Alert.findOne({ alertKey: req.body.alertKey });
      return res.json(existing);
    }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;