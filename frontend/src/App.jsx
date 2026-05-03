import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthProvider";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import AlertsPage from "./pages/AlertsPage";
import TransportersPage from "./pages/TransportersPage";
import TransporterDetailPage from "./pages/TransporterDetailPage";
import TransporterDashboard from "./pages/TransporterDashboard";
import ProductsPage from "./pages/ProductsPage";
import PharmacyDashboard from "./pages/PharmacyDashboard";
import PharmacyCommandeDetail from "./pages/PharmacyCommandeDetail";

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Page login — accessible sans connexion */}
          <Route path="/login" element={<LoginPage />} />

          {/* Pages protégées — redirigent vers /login si pas connecté */}
          <Route
            path="/"
            element={
              <ProtectedRoute role="ADMIN">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/alerts"
            element={
              <ProtectedRoute role="ADMIN">
                <AlertsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transporters"
            element={
              <ProtectedRoute role="ADMIN">
                <TransportersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transporters/:id"
            element={
              <ProtectedRoute role="ADMIN">
                <TransporterDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/products"
            element={
              <ProtectedRoute role="ADMIN">
                <ProductsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transporter"
            element={
              <ProtectedRoute role="TRANSPORTER">
                <TransporterDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pharmacy"
            element={
              <ProtectedRoute role="PHARMACY">
                <PharmacyDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pharmacy/commande/:id"
            element={
              <ProtectedRoute role="PHARMACY">
                <PharmacyCommandeDetail />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;