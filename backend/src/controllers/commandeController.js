const Commande = require("../models/Commande");
const Seuil = require("../models/Seuil");
const { registerCommandeOnChain } = require("../services/blockchainService");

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
    const commande = await Commande.findById(req.params.id).populate("pharmacy transporter");

    if (!commande) {
      return res.status(404).json({ error: "Commande introuvable" });
    }

    commande.status = status;
    await commande.save();

    // Enregistrer sur la blockchain lors de la livraison (non bloquant)
    if (status === "DELIVERED") {
      const pharmacyName  = commande.pharmacy?.nameU  || commande.pharmacy;
      const transportName = commande.transporter?.nameU || commande.transporter;
      const description   = `Livraison DELIVERED → ${pharmacyName} par ${transportName}`;
      registerCommandeOnChain(commande._id.toString(), description).then((txHash) => {
        if (txHash) {
          Commande.findByIdAndUpdate(commande._id, { blockchainHash: txHash }).catch(() => {});
          console.log(`⛓️  Commande [${commande._id}] DELIVERED on-chain → ${txHash}`);
        }
      });
    }

    res.json(commande);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};