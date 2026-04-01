const User = require("../models/user");

exports.getTransporters = async (req, res) => {
  try {
    // Récupérer tous les utilisateurs avec le rôle 'TRANSPORTER'
    const transporters = await User.find({ role: "TRANSPORTER" });

    if (transporters.length === 0) {
      return res.status(404).json({ message: "Aucun transporteur trouvé." });
    }

    res.status(200).json(transporters);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};