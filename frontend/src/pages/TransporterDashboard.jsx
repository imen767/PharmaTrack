import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";
import { io } from "socket.io-client";
import API from "../services/api";
import "../templates/AdminDashboard.css";

const SOCKET_URL = "http://localhost:5000";

const TransporterDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [commandes, setCommandes] = useState([]);
  const [messages, setMessages]   = useState([]);
  const [msgInput, setMsgInput]   = useState("");
  const chatEndRef = useRef(null);
  const socketRef  = useRef(null);

  // Fetch commandes du transporteur connecté
  useEffect(() => {
    API.get("/commandes").then((res) => {
      const mine = res.data.filter(
        (c) => String(c.transporter?._id || c.transporter) === String(user?.id)
      );
      setCommandes(mine);
    });
  }, [user]);

  // Socket — chat
  useEffect(() => {
    const socket = io(SOCKET_URL);
    socketRef.current = socket;
    socket.emit("joinChat", user?.id);
    socket.on("newMessage", (msg) => setMessages((prev) => [...prev, msg]));
    return () => socket.disconnect();
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!msgInput.trim()) return;
    socketRef.current?.emit("sendMessage", {
      transporterId: user?.id,
      message: msgInput.trim(),
      sender: user?.nameU || "Transporteur",
    });
    setMsgInput("");
  };

  const STATUS_COLOR = {
    PENDING:    { bg: "#fff3e0", color: "#f57c00" },
    IN_TRANSIT: { bg: "#e3f2fd", color: "#1565c0" },
    DELIVERED:  { bg: "#e8f5e9", color: "#2e7d32" },
    CANCELLED:  { bg: "#ffebee", color: "#c62828" },
  };

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
          <p>Transporteur</p>
        </div>
        <div className="menu-item active">Dashboard</div>
        <div
          className="menu-item"
          style={{ marginTop: "auto", color: "#c62828" }}
          onClick={() => { logout(); navigate("/login"); }}
        >
          Déconnexion
        </div>
      </aside>

      {/* MAIN */}
      <main className="content" style={{ display: "flex", gap: "20px", padding: "24px" }}>

        {/* LEFT — commandes */}
        <div style={{ flex: 1 }}>
          <div style={{ marginBottom: "24px" }}>
            <h1 style={{ margin: 0 }}>Bienvenue, {user?.nameU || "Transporteur"}</h1>
            <p style={{ color: "#888", marginTop: "4px", fontFamily: "monospace", fontSize: "13px" }}>
              {user?.walletAddress}
            </p>
          </div>

          <h3 style={{ marginBottom: "12px" }}>Mes commandes</h3>

          {commandes.length === 0 && (
            <p style={{ color: "#aaa" }}>Aucune commande assignée.</p>
          )}

          {commandes.map((cmd) => {
            const s = STATUS_COLOR[cmd.status] || { bg: "#f5f5f5", color: "#555" };
            return (
              <div key={cmd._id} style={{
                background: "white", border: "1px solid #e0e0e0",
                borderRadius: "12px", padding: "16px 20px", marginBottom: "12px",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <span style={{ fontFamily: "monospace", fontSize: "13px", color: "#3949ab", fontWeight: "600" }}>
                    {cmd._id}
                  </span>
                  <span style={{
                    background: s.bg, color: s.color,
                    borderRadius: "20px", padding: "3px 12px", fontSize: "12px", fontWeight: "700",
                  }}>
                    {cmd.status}
                  </span>
                </div>
                <div style={{ fontSize: "13px", color: "#555" }}>
                  {cmd.products?.map((p) => (
                    <span key={p._id} style={{ marginRight: "12px" }}>• {p.name} ({p.quantity})</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT — Chat avec Admin */}
        <div style={{
          width: "300px", flexShrink: 0, background: "white",
          border: "1px solid #e0e0e0", borderRadius: "12px",
          display: "flex", flexDirection: "column",
          position: "sticky", top: "24px", maxHeight: "calc(100vh - 80px)",
        }}>
          <div style={{ padding: "16px", borderBottom: "1px solid #f0f0f0" }}>
            <div style={{ fontWeight: "700", fontSize: "15px" }}>Chat</div>
            <div style={{ fontSize: "12px", color: "#888" }}>Admin PharmaTrack</div>
          </div>

          <div style={{
            flex: 1, overflowY: "auto", padding: "12px",
            display: "flex", flexDirection: "column", gap: "8px", minHeight: "300px",
          }}>
            {messages.length === 0 && (
              <p style={{ color: "#ccc", fontSize: "12px", textAlign: "center", marginTop: "20px" }}>
                Aucun message
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} style={{
                alignSelf: m.sender !== "Admin" ? "flex-end" : "flex-start",
                background: m.sender !== "Admin" ? "#4CAF50" : "#f5f5f5",
                color: m.sender !== "Admin" ? "white" : "#333",
                borderRadius: "12px", padding: "8px 12px",
                maxWidth: "80%", fontSize: "13px",
              }}>
                <div>{m.message}</div>
                <div style={{ fontSize: "10px", opacity: 0.7, marginTop: "2px" }}>
                  {new Date(m.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div style={{ padding: "12px", borderTop: "1px solid #f0f0f0", display: "flex", gap: "8px" }}>
            <input
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Envoyer un message..."
              style={{
                flex: 1, padding: "8px 12px", borderRadius: "20px",
                border: "1px solid #e0e0e0", fontSize: "13px", outline: "none",
              }}
            />
            <button onClick={sendMessage} style={{
              background: "#4CAF50", color: "white", border: "none",
              borderRadius: "50%", width: "36px", height: "36px",
              cursor: "pointer", fontSize: "16px", flexShrink: 0,
            }}>
              ➤
            </button>
          </div>
        </div>

      </main>
    </div>
  );
};

export default TransporterDashboard;
