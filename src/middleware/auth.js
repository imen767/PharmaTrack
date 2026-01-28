const jwt=require('jsonwebtoken');
const JWT_SECRET=process.env.JWT_SECRET;


const authMiddleware = (roles = []) => {
    // roles peut être une string ou un tableau
    if (typeof roles === 'string') roles = [roles];

    return (req, res, next) => {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Token manquant" });
        }

        const token = authHeader.split(" ")[1];
        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            req.user = decoded; // { userId, role }
            
            if (roles.length && !roles.includes(decoded.role)) {
                return res.status(403).json({ message: "Accès refusé" });
            }
next();
        } catch (err) {
            return res.status(401).json({ message: "Token invalide" });
        }
    };
};

module.exports = authMiddleware;