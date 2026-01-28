const Lot = require("../models/Lot");

exports.createLot = async (req, res) => {
  try {
    const lot = await Lot.create(req.body);
    res.status(201).json(lot);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getLots = async (req, res) => {
  const lots = await Lot.find()
    .populate("product");
  res.json(lots);
};
