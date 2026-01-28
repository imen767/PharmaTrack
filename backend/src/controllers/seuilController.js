const Seuil = require("../models/Seuil");

exports.createSeuil = async (req, res) => {
  try {
    const seuil = await Seuil.create(req.body);
    res.status(201).json(seuil);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
