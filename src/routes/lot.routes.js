const express= require("express");
const Lot = require("../models/Lot"); // CommonJS

const router = express.Router();
// POST /api/lots → créer un lot
router.post("/", async (req, res) => {
    try {
        const lot = new Lot(req.body);
        await lot.save();
        res.status(201).json(lot);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});
// GET /api/lots → récupérer tous les lots
router.get("/", async (req, res) => {
    try {
        const lots = await Lot.find();
        res.status(200).json(lots);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// GET /api/lots/:id → récupérer un lot par son ID
router.get("/:id", async (req, res) => {
    try {
        const lot = await Lot.findById(req.params.id);
        if (!lot) {
            return res.status(404).json({ error: "Lot not found" });
        }
        res.status(200).json(lot);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// @route   DELETE /api/lots/:id
// @desc    Delete a lot
router.delete("/:id", async (req, res) => {
  try {
    await Lot.findByIdAndDelete(req.params.id);
    res.json({ message: "Lot deleted successfully" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;