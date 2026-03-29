const express = require("express");
const Command = require("../models/Command");

const router = express.Router();

// POST → créer une commande
router.post("/", async (req, res) => {
  try {
    const { product, lotId, clientId, quantity, transporterName, status } = req.body;

    if (!product || !lotId || !clientId || !quantity) {
      return res.status(400).json({ message: "product, lotId, clientId and quantity are required" });
    }

    const command = new Command({
      product,
      lotId,
      clientId,
      quantity,
      transporterName: transporterName || "",
      status: status || "En cours",
    });

    const savedCommand = await command.save();

    // Émettre l'événement en temps réel
    const io = req.app.get("io");
    if (io) io.emit("commandAdded", savedCommand);

    res.status(201).json(savedCommand);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET → toutes les commandes
router.get("/", async (req, res) => {
  try {
    const commands = await Command.find().sort({ createdAt: -1 });
    res.json(commands);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET → commandes d’un client
router.get("/client/:clientId", async (req, res) => {
  try {
    const { clientId } = req.params;
    const commands = await Command.find({ clientId }).sort({ createdAt: -1 });
    res.json(commands);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET → commandes d’un transporteur
router.get("/transporter/:name", async (req, res) => {
  try {
    const commands = await Command.find({ transporterName: req.params.name }).sort({ createdAt: -1 });
    res.json(commands);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT → mettre à jour
router.put("/:id", async (req, res) => {
  try {
    const updatedCommand = await Command.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedCommand) return res.status(404).json({ message: "Command not found" });

    const io = req.app.get("io");
    if (io) io.emit("commandUpdated", updatedCommand);

    res.json(updatedCommand);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE → supprimer
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Command.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Command not found" });

    const io = req.app.get("io");
    if (io) io.emit("commandDeleted", req.params.id);

    res.json({ message: "Command deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;