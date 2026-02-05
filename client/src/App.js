import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";

import Login from "./pages/Login";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import TransportControl from "./pages/TransportControl";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Redirect racine */}
        <Route path="/" element={<Navigate to="/login" />} />

        {/* Login */}
        <Route path="/login" element={<Login />} />

        {/* HOME = LAYOUT */}
        <Route
          path="/home"
          element={
            <PrivateRoute>
              <Home />
            </PrivateRoute>
          }
        >
          {/* PAGE PAR DÉFAUT */}
          <Route index element={<Dashboard />} />

          {/* SOUS-PAGES */}
          <Route path="products" element={<Products />} />
          <Route path="transport" element={<TransportControl />} />
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
