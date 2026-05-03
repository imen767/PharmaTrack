const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    transporterId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    sender:        { type: String, required: true },
    message:       { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", messageSchema);
