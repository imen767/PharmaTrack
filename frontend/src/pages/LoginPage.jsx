import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import API from "../services/api";

const LoginPage = () => {
  // step : où on en est dans le processus
  // idle = rien fait, connecting = MetaMask s'ouvre,
  // signing = en attente de signature, done = terminé
  const [step, setStep] = useState("idle");
  const [error, setError] = useState("");
  const [walletAddress, setWalletAddress] = useState("");

  const navigate = useNavigate();
  const { login } = useAuth(); // récupère la fonction login du contexte

  const connectAndLogin = async () => {
    setError("");
    // Vider l'ancienne session avant de re-login
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    // 1. Vérifier que MetaMask est installé
    if (!window.ethereum) {
      setError("MetaMask n'est pas installé.");
      return;
    }

    try {
      // 2. Demander à MetaMask de connecter le wallet
      setStep("connecting");
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const address = accounts[0];
      setWalletAddress(address);

      // 3. Envoyer l'adresse au backend → récupérer le nonce
      const nonceRes = await API.post("/auth/wallet", {
        walletAddress: address,
      });

      // Le backend répond avec le message à signer
      const message = nonceRes.data.message;

      // 4. Demander à MetaMask de signer ce message
      setStep("signing");
      const signature = await window.ethereum.request({
        method: "personal_sign",
        params: [message, address],
      });

      // 5. Envoyer la signature au backend pour vérification
      setStep("done");
      const authRes = await API.post("/auth/wallet", {
        walletAddress: address,
        signature,
      });

      // 6. Sauvegarder le token + rediriger selon le rôle
      const userData = authRes.data.user;
      console.log("🔑 USER ROLE:", userData.role, "| USER:", userData);
      login(userData, authRes.data.token);
      if (userData.role === "TRANSPORTER") {
        navigate("/transporter");
      } else if (userData.role === "PHARMACY") {
        navigate("/pharmacy");
      } else {
        navigate("/");
      }

    } catch (err) {
      setStep("error");

      if (err.code === 4001) {
        // L'utilisateur a refusé dans MetaMask
        setError("Vous avez refusé la connexion MetaMask.");
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError(err.message || "Erreur lors de l'authentification.");
      }
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(135deg, #e8f5e9 0%, #e3f2fd 50%, #f3e5f5 100%)",
    }}>
      <div style={{
        background: "white",
        borderRadius: "20px",
        padding: "48px 40px",
        width: "100%",
        maxWidth: "460px",
        boxShadow: "0 20px 60px rgba(0,0,0,0.08)",
        textAlign: "center",
      }}>

        {/* Header */}
        <h1 style={{ fontSize: "28px", color: "#1a1a2e", margin: "0 0 8px" }}>
          PharmaTrack
        </h1>
        <p style={{ color: "#777", fontSize: "14px", marginBottom: "32px" }}>
          Traçabilité pharmaceutique sécurisée par blockchain
        </p>

        {/* Wallet address si connecté */}
        {walletAddress && (
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "#f0faf0",
            border: "1px solid #c8e6c9",
            color: "#2e7d32",
            padding: "8px 16px",
            borderRadius: "50px",
            fontFamily: "monospace",
            fontSize: "14px",
            marginBottom: "16px",
          }}>
            <span style={{
              width: "8px", height: "8px",
              borderRadius: "50%", background: "#4CAF50",
            }} />
            {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
          </div>
        )}

        {/* Status */}
        {step === "connecting" && (
          <p style={{ color: "#666", fontSize: "14px" }}>
            Connexion à MetaMask en cours...
          </p>
        )}
        {step === "signing" && (
          <p style={{ color: "#666", fontSize: "14px" }}>
            Veuillez signer le message dans MetaMask...
          </p>
        )}
        {step === "done" && !error && (
          <p style={{ color: "#4CAF50", fontWeight: "600", fontSize: "14px" }}>
            Authentification réussie ! Redirection...
          </p>
        )}

        {/* Error */}
        {error && (
          <div style={{
            background: "#fff3f3",
            border: "1px solid #ffcdd2",
            color: "#c62828",
            padding: "12px 16px",
            borderRadius: "10px",
            fontSize: "13px",
            marginBottom: "16px",
            textAlign: "left",
          }}>
            {error}
          </div>
        )}

        {/* Button */}
        <button
          onClick={connectAndLogin}
          disabled={step === "connecting" || step === "signing"}
          style={{
            width: "100%",
            padding: "14px 24px",
            border: "none",
            borderRadius: "12px",
            background: "#4CAF50",
            color: "white",
            fontSize: "16px",
            fontWeight: "600",
            cursor: step === "connecting" || step === "signing"
              ? "not-allowed" : "pointer",
            opacity: step === "connecting" || step === "signing" ? 0.7 : 1,
            marginBottom: "24px",
          }}
        >
          {step === "idle" || step === "error"
            ? "Se connecter avec MetaMask"
            : step === "connecting"
            ? "Connexion..."
            : step === "signing"
            ? "En attente de signature..."
            : "Redirection..."}
        </button>

        {/* Footer */}
        <p style={{ fontSize: "12px", color: "#999" }}>
          Votre wallet sera utilisé pour signer les transactions blockchain.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;