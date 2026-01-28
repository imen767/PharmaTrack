const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); // pour hasher le mot de passe

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true // pour éviter les doublons
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['MANUFACTURER','DISTRIBUTOR','REGULATOR'],
        required: true
    },
    walletAddress: {
        type: String,
        unique: true,
        sparse: true // autorise null si certains n’ont pas de wallet
    }
}, {
    timestamps: true
});


module.exports = mongoose.model("User", UserSchema);
