const mongoose = require("mongoose");

const CommandSchema = new mongoose.Schema(
  {
    lotId: { 
      type: String, 
      required: true,
      unique: true
    },

    clientId: { 
      type: String, 
      required: true 
    },

    // ✅ plusieurs produits
    products: [
      {
        name: { type: String, required: true },
        quantity: { type: Number, required: true }
      }
    ],

    transporterName: { 
      type: String 
    },
    transporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // référence au modèle User (transporteur)
    },

    // ✅ seuils (LE POINT CENTRAL)
    thresholds: {
      temperatureMin: { type: Number },
      temperatureMax: { type: Number },
      humidityMin: { type: Number },
      humidityMax: { type: Number },
      lightMin: { type: Number },
      lightMax: { type: Number }
    },

    // ✅ status dynamique
    status: {
      type: String,
      enum: ["En cours", "normale", "anomalie", "livré"],
      default: "En Attente",
    },

    // ✅ juste pour affichage (optionnel mais utile)
    lastAlert: {
      type: String,
      default: null
    }

  },
  { timestamps: true }
);

module.exports = mongoose.model("Command", CommandSchema);