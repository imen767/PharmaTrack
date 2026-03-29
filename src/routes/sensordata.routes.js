const express = require("express");
const router = express.Router();
const SensorData = require("../models/SensorData");


// ✅ 1️⃣ Ajouter une donnée capteur + envoyer au socket
router.post("/", async (req, res) => {
  try {

    const { lotId, value } = req.body;

    if (!lotId || !value) {
      return res.status(400).json({ message: "Champs manquants" });
    }

    const sensorData = new SensorData({
      lotId,
      value
    });

    const savedData = await sensorData.save();

    // 🔥 Récupérer socket.io
    const io = req.app.get("io");

    // 🔥 Envoyer la donnée à tous les clients connectés
    io.emit("sensorData", savedData);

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

    const data = await SensorData.find({
      lotId: req.params.lotId
    });

    res.json(data);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ 4️⃣ Supprimer une donnée
router.delete("/:id", async (req, res) => {
  try {

    await SensorData.findByIdAndDelete(req.params.id);

    res.json({ message: "SensorData supprimée avec succès" });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


module.exports = router;