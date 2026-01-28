const express = require("express");
const router = express.Router();
const SensorData = require("../models/SensorData");


// ✅ 1️⃣ Ajouter une donnée de capteur
router.post("/", async (req, res) => {
  try {
    const { lotId, sensorType, value } = req.body;

    if (!lotId || !sensorType || value === undefined) {
      return res.status(400).json({ message: "Champs manquants" });
    }

    const sensorData = new SensorData({
      lotId,
      sensorType,
      value
    });

    const savedData = await sensorData.save();
    res.status(201).json(savedData);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ 2️⃣ Récupérer toutes les données
router.get("/", async (req, res) => {
  try {
    const data = await SensorData
      .find()
      .populate("lotId");

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ 3️⃣ Récupérer les données d’un lot
router.get("/lot/:lotId", async (req, res) => {
  try {
    const data = await SensorData.find({ lotId: req.params.lotId });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ 4️⃣ Récupérer les données par type de capteur
router.get("/type/:sensorType", async (req, res) => {
  try {
    const data = await SensorData.find({
      sensorType: req.params.sensorType.toUpperCase()
    });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ 5️⃣ Récupérer les données d’un lot + type capteur
router.get("/lot/:lotId/type/:sensorType", async (req, res) => {
  try {
    const data = await SensorData.find({
      lotId: req.params.lotId,
      sensorType: req.params.sensorType.toUpperCase()
    });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ 6️⃣ Supprimer une donnée
router.delete("/:id", async (req, res) => {
  try {
    await SensorData.findByIdAndDelete(req.params.id);
    res.json({ message: "SensorData supprimée avec succès" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
