import express from "express";
import Lot from "../src/models/Lot.js";

const router = express.Router();


router.get('/', async (req, res) => {
  try {
    const lots = await Lot.find(); 
    res.json(lots);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE a lot
router.post("/", async (req, res) => {
    try {
        const { productId, batchNumber, status } = req.body;

        const lot = new Lot({
            productId,
            batchNumber,
            status
        });

        const savedLot = await lot.save();
        res.status(201).json(savedLot);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
