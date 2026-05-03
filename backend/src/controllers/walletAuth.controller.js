const User = require("../models/user");
const crypto = require("crypto");
const { ethers } = require("ethers");
const jwt = require("jsonwebtoken");

exports.walletAuth = async (req, res) => {
  try {
    const { walletAddress: rawAddress, signature, role, nameU } = req.body;

    if (!rawAddress) {
      return res.status(400).json({ message: "Wallet address required" });
    }

    const walletAddress = rawAddress.toLowerCase();
    let user = await User.findOne({ walletAddress: { $regex: new RegExp(`^${walletAddress}$`, "i") } });

    // 1️⃣ Nouvel utilisateur → créer + nonce
    if (!user) {
      user = await User.create({
        walletAddress,
        role,
        nameU,
        nonce: crypto.randomBytes(16).toString("hex"),
      });
    console.log("🆕 NEW USER CREATED");
    console.log("🧩 NONCE GENERATED :", user.nonce);
      return res.json({
        step: "SIGN_MESSAGE",
        message: `Login with nonce: ${user.nonce}`,
      });
    }

    // 2️⃣ Utilisateur existant mais pas encore signé
    if (!signature) {
      user.nonce = crypto.randomBytes(16).toString("hex");
      await user.save();
      console.log("🔁 NONCE REGENERATED :", user.nonce);
      return res.json({
        step: "SIGN_MESSAGE",
        message: `Login with nonce: ${user.nonce}`,
      });
    }

    // 3️⃣ Vérifier la signature
    const message = `Login with nonce: ${user.nonce}`;
    console.log("🔐 EXPECTED MESSAGE :", message);
    console.log("✍️ SIGNATURE RECEIVED :", signature);
    console.log("👛 WALLET PROVIDED :", walletAddress);
    const recoveredAddress = ethers.verifyMessage(message, signature);
    console.log("🔎 RECOVERED ADDRESS :", recoveredAddress);
    if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      return res.status(401).json({ message: "Invalid signature" });
    }

    // 4️⃣ Auth OK → reset nonce
    user.nonce = crypto.randomBytes(16).toString("hex");
    await user.save();

    // 5️⃣ Générer JWT (ICI user existe bien)
    console.log("JWT_SECRET SIGN:", process.env.JWT_SECRET);
    const token = jwt.sign(
      {
        id: user._id,
        walletAddress: user.walletAddress,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "90d" }
    );

    return res.json({
      message: "Wallet authenticated",
      token,
      user: {
        id: user._id,
        nameU: user.nameU,
        walletAddress: user.walletAddress,
        role: user.role,
      },
    });
    console.log("✅ SIGNATURE VALID");
console.log("🎟️ JWT GENERATED FOR USER :", user.walletAddress);

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

