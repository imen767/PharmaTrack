const User = require("../models/user");

exports.walletAuth = async (req, res) => {
  try {
    const { walletAddress, role, nameU } = req.body;

    if (!walletAddress) {
      return res.status(400).json({ message: "Wallet address required" });
    }

    let user = await User.findOne({ walletAddress });

    if (!user) {
      // Création automatique si nouvel utilisateur
      user = await User.create({
        walletAddress,
        role,
        nameU,
      });
    }

    res.json({
      message: "Wallet authenticated",
      user,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
