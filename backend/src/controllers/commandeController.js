const Commande = require("../models/Commande");
const Seuil = require("../models/Seuil");

// Créer une commande
exports.createCommande = async (req, res) => {
  try {
    const { transporter, pharmacy, products, seuil } = req.body;

    // Vérifier que le seuil existe
    const seuilData = await Seuil.findById(seuil);
    if (!seuilData) {
      return res.status(404).json({ error: "Seuil introuvable" });
    }

    const commande = await Commande.create({
      transporter,
      pharmacy,
      products,
      seuil,
    });

    res.status(201).json(commande);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Récupérer toutes les commandes
exports.getCommandes = async (req, res) => {
  try {
    const commandes = await Commande.find()
      .populate("transporter")
      .populate("pharmacy")
      .populate("seuil");

    res.json(commandes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Mettre à jour le status
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const commande = await Commande.findById(req.params.id);

    if (!commande) {
      return res.status(404).json({ error: "Commande introuvable" });
    }

    commande.status = status;
    await commande.save();

    res.json(commande);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};