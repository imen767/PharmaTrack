// PrivateRoute.js
import { Navigate } from "react-router-dom";

function PrivateRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role"); // récupère le rôle stocké

  // 1️⃣ Vérifier si le token existe
  if (!token) {
    return <Navigate to="/login" />; // redirige vers login
  }

  // 2️⃣ Vérifier si le token est expiré
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      return <Navigate to="/login" />;
    }
  } catch (err) {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    return <Navigate to="/login" />;
  }

  // 3️⃣ Vérifier le rôle si allowedRoles est défini
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/login" />; // rôle non autorisé
  }

  // 4️⃣ Tout est ok
  return children;
}

export default PrivateRoute;