module.exports = (allowedRoles = []) => {
  return (req, res, next) => {
    // req.user vient du middleware requireAuth
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden: insufficient permissions",
      });
    }

    next();
  };
};
