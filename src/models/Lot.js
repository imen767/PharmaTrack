const mongoose = require("mongoose");

const LotSchema = new mongoose.Schema(
  {
    lotNumber: {
      type: String,
      required: true,
      unique: true
    },

    productName: {
      type: String,
      required: true
    },

    manufacturer: {
      type: String,
      required: true
    },

    productionDate: {
      type: Date,
      required: true
    },

    expirationDate: {
      type: Date,
      required: true
    },


    thresholds: {
      temperatureMin: Number,
      temperatureMax: Number,
      humidityMin: Number,
      humidityMax: Number
    },

    blockchainHash: {
      type: String
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Lot", LotSchema);
