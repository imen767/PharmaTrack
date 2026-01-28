const Capteur = require("../models/Capteur");

exports.createCapteur = async (req, res) => {
  try {
    const capteur = await Capteur.create(req.body);
    res.status(201).json(capteur);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
