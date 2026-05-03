const Alert = require("../models/Alert");
const Seuil = require("../models/Seuil");
const Commande = require("../models/Commande");


exports.createAlert = async (req, res) => {
  try {
    const { commande, temp, hum, light } = req.body;

    // Récupérer la commande avec son seuil
    const commandeData = await Commande.findById(commande).populate("seuil");
    if (!commandeData) {
      return res.status(404).json({ error: "Commande introuvable" });
    }

    const seuil = commandeData.seuil;
    if (!seuil) {
      return res.status(404).json({ error: "Seuil non défini pour cette commande" });
    }

    let alertsCreated = [];

    // TEMP
    if (temp > seuil.tempHigh) {
      alertsCreated.push({ type: "TEMP_HIGH", value: temp, threshold: seuil.tempHigh });
    }
    if (temp < seuil.tempLow) {
      alertsCreated.push({ type: "TEMP_LOW", value: temp, threshold: seuil.tempLow });
    }

    // HUM
    if (hum > seuil.humHigh) {
      alertsCreated.push({ type: "HUM_HIGH", value: hum, threshold: seuil.humHigh });
    }
    if (hum < seuil.humLow) {
      alertsCreated.push({ type: "HUM_LOW", value: hum, threshold: seuil.humLow });
    }

    // LIGHT
    if (light > seuil.lightHigh) {
      alertsCreated.push({ type: "LIGHT_HIGH", value: light, threshold: seuil.lightHigh });
    }
    if (light < seuil.lightLow) {
      alertsCreated.push({ type: "LIGHT_LOW", value: light, threshold: seuil.lightLow });
    }

    if (alertsCreated.length === 0) {
      return res.status(200).json({ message: "Aucune alerte" });
    }

    let savedAlerts = [];

    for (let alertData of alertsCreated) {
      // Pas de blockchain ici — l'admin signera manuellement
      const alert = await Alert.create({
        commande,
        type: alertData.type,
        value: alertData.value,
        threshold: alertData.threshold,
      });

      savedAlerts.push(alert);

      if (global.io) {
        global.io.emit("alertCreated", alert);
      }
    }

    res.status(201).json(savedAlerts);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find().populate("commande");
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAlertsByCommande = async (req, res) => {
  try {
    const alerts = await Alert.find({ commande: req.params.commandeId }).populate("commande");
    res.json(alerts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const alert = await Alert.findById(req.params.id);

    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    alert.status = status;
    await alert.save();

    const populated = await Alert.findById(alert._id).populate("commande");
    if (global.io) global.io.emit("alertUpdated", populated);

    res.json(alert);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Signature admin : le frontend envoie le txHash après avoir signé via MetaMask
exports.signAlert = async (req, res) => {
  try {
    const { blockchainHash, signerAddress } = req.body;
    if (!blockchainHash) {
      return res.status(400).json({ error: "blockchainHash requis" });
    }

    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    // Autoriser la mise à jour si l'alerte n'a pas encore de signature admin
    // (blockchainHash auto = créé par le backend lors de la détection MQTT)
    alert.adminBlockchainHash = blockchainHash;
    alert.signerAddress       = signerAddress || null;
    alert.status              = "ACKNOWLEDGED";
    await alert.save();

    const populated = await Alert.findById(alert._id).populate("commande");
    if (global.io) global.io.emit("alertUpdated", populated);

    res.json(alert);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};