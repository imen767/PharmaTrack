import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";

const ProtectedRoute = ({ children, role }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // Si un rôle est requis et que l'utilisateur ne l'a pas → redirection
  if (role && user?.role !== role) {
    if (user?.role === "TRANSPORTER") return <Navigate to="/transporter" replace />;
    if (user?.role === "PHARMACY")    return <Navigate to="/pharmacy" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
