import React, { useState } from "react";
import "../css/Login.css";
import API from "../services/api";
import { useNavigate } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await API.post("/api/auth/login", {
        email,
        password,
      });

      // Stocker le token et le rôle
localStorage.setItem("token", response.data.token);
localStorage.setItem("role", response.data.user.role);
localStorage.setItem("user", JSON.stringify(response.data.user));

// Rediriger selon le rôle
if (response.data.user.role === "TRANSPORTER") {
  navigate("/dashboard");
} else if (response.data.user.role === "DISTRIBUTOR") {
  navigate("/dashboard");
} else if (response.data.user.role === "CLIENT") {
  navigate("/dashboard");
} else {
  navigate("/"); // fallback vers login
}
    } catch (err) {
      setError("Email ou mot de passe incorrect");
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">

        {/* LEFT */}
        <div className="login-left">
          <div className="app-name">💊 pharma-app</div>

          <h2>Welcome back</h2>
          <p>Connectez-vous pour accéder à votre espace</p>

          {error && <p style={{ color: "red" }}>{error}</p>}

          <form onSubmit={handleSubmit}>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit">Login</button>
          </form>

          <button className="google-btn">
            Continue with Google
          </button>
        </div>

        {/* RIGHT */}
        <div className="login-right"></div>

      </div>
    </div>
  );
}

export default Login;
