const express = require("express");
const mongoose = require("mongoose");
const Command = require("../models/Command");

const router = express.Router();

// ✅ POST → créer une commande
router.post("/", async (req, res) => {
  try {
    const { products, lotId, clientId, transporterName, transporterId, thresholds } = req.body;

    // 🔥 validation
    if (!products || !lotId || !clientId || !thresholds) {
      return res.status(400).json({
        message: "products, lotId, clientId and thresholds are required"
      });
    }

    const command = new Command({
      products,
      lotId,
      clientId,
      transporterName: transporterName || "",
      transporterId: transporterId || null, // 🔹 Ajout du transporterId
      thresholds,
      status: "En cours"
    });

    const savedCommand = await command.save();

    // 📡 temps réel
    const io = req.app.get("io");
    if (io) io.emit("commandAdded", savedCommand);

    res.status(201).json(savedCommand);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ✅ GET → toutes les commandes
router.get("/", async (req, res) => {
  try {
    const commands = await Command.find().sort({ createdAt: -1 });
    res.json(commands);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ✅ GET → commandes d’un client
router.get("/client/:clientId", async (req, res) => {
  try {
    const commands = await Command.find({
      clientId: req.params.clientId
    }).sort({ createdAt: -1 });

    res.json(commands);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// ✅ GET → commandes d'un transporteur
router.get("/transporter/:transporterId", async (req, res) => {
  try {
    const name = req.query.name;

    console.log("====== ROUTE TRANSPORTER ======");
    console.log("name:", name);

    const commands = await Command.find({
      transporterName: name
    }).sort({ createdAt: -1 });

    console.log("trouvées:", commands.length);

    res.json(commands);
  } catch (err) {
    console.error("ERREUR ROUTE:", err);
    res.status(500).json({ error: err.message });
  }
});

// ✅ PUT → mise à jour (manuelle)
router.put("/:id", async (req, res) => {
  try {
    const updatedCommand = await Command.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    if (!updatedCommand) {
      return res.status(404).json({ message: "Command not found" });
    }

    const io = req.app.get("io");
    if (io) io.emit("commandUpdated", updatedCommand);

    res.json(updatedCommand);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ✅ DELETE → supprimer
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Command.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Command not found" });
    }

    const io = req.app.get("io");
    if (io) io.emit("commandDeleted", req.params.id);

    res.json({ message: "Command deleted" });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ✅ BONUS → changer status (livré par exemple)
router.put("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    const updated = await Command.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    const io = req.app.get("io");
    if (io) io.emit("commandUpdated", updated);

    res.json(updated);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;