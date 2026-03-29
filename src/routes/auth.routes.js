// routes/auth.js
const express = require('express');
const router = express.Router();
const User = require('../models/User'); // ton modèle User.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 🔐 Clé secrète JWT
const JWT_SECRET = process.env.JWT_SECRET || "supersecret123";

// 1️⃣ Inscription (register)
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role, walletAddress } = req.body;

        // Vérifier les champs
        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: "Champs manquants" });
        }

        // Vérifier si l'utilisateur existe
        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "Email déjà utilisé" });

        // Hasher le mot de passe
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Créer l'utilisateur
        const user = new User({
            name,
            email,
            password: hashedPassword,
            role,
            walletAddress
        });

        await user.save();

        res.status(201).json({
            message: "Utilisateur créé avec succès",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                walletAddress: user.walletAddress
            }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 2️⃣ Connexion (login)
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Champs manquants" });
        }

        // Chercher l'utilisateur
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "Utilisateur non trouvé" });

        // Comparer le mot de passe
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: "Mot de passe incorrect" });

        // Générer un token JWT
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.status(200).json({
            message: "Login réussi",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                walletAddress: user.walletAddress
            }
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// 3️⃣ GET ALL USERS
router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password"); // ne pas envoyer password
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
