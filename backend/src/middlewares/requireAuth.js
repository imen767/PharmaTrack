const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  console.log("Authorization Header:", authHeader);  // Affiche le header Authorization

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];
  console.log("Token Extracted:", token);  // Affiche le token extrait

  try {
    console.log("JWT_SECRET VERIFY:", process.env.JWT_SECRET);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("Decoded token:", decoded);  // Affiche le contenu du token décodé
    req.user = decoded;  // Attache l'utilisateur à la requête
    next();  // Passe à la route suivante
  } catch (err) {
    console.error("Error decoding token:", err);  // Si le token est invalide
    return res.status(401).json({ message: "Invalid token" });
  }
};
