import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { io } from "socket.io-client";

// Socket unique partagé — évite les connexions multiples
const socket = io("http://localhost:5000", { autoConnect: true });

/**
 * ChatPanel — chat générique entre deux parties.
 * Props:
 *  - room: string — ex: "admin_transporter_<id>"
 *  - senderRole: "admin" | "transporter" | "client"
 *  - senderName: string
 *  - title: string
 */
function ChatPanel({ room, senderRole = "admin", senderName = "Admin", title = "💬 Chat" }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const chatEndRef = useRef(null);
  // Garde en mémoire la room précédente pour bien nettoyer les listeners
  const prevRoomRef = useRef(null);

  // Charger l'historique quand la room change
  useEffect(() => {
    if (!room) return;
    setMessages([]); // reset avant de charger la nouvelle room

    axios
      .get(`http://localhost:5000/api/chat/room/${encodeURIComponent(room)}`)
      .then((res) => setMessages(res.data))
      .catch(() => {});
  }, [room]);

  // Écouter les nouveaux messages via socket — se re-abonne quand room change
  useEffect(() => {
    if (!room) return;

    // Nettoyer l'ancien listener si la room a changé
    if (prevRoomRef.current && prevRoomRef.current !== room) {
      socket.off(`chat_${prevRoomRef.current}`);
    }
    prevRoomRef.current = room;

    const event = `chat_${room}`;

    const handleMessage = (msg) => {
      setMessages((prev) => {
        // Éviter les doublons (optimistic update déjà ajouté)
        const isDup = prev.some(
          (m) =>
            m.time === msg.time &&
            m.sender === msg.sender &&
            m.text === msg.text
        );
        return isDup ? prev : [...prev, msg];
      });
    };

    socket.on(event, handleMessage);

    return () => {
      socket.off(event, handleMessage);
    };
  }, [room]);

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e) => {
    e?.preventDefault();
    if (!input.trim() || !room) return;

    const msg = {
      room,
      sender: senderRole,
      senderName,
      text: input.trim(),
      time: new Date().toISOString(),
    };

    // Optimistic update
    setMessages((prev) => [...prev, msg]);
    setInput("");

    try {
      // 1. Sauvegarder en DB via POST (le serveur émet aussi le socket depuis la route)
      await axios.post("http://localhost:5000/api/chat", msg);
      // 2. Émettre via socket pour que l'autre partie reçoive en temps réel
      socket.emit("sendChatMessage", msg);
    } catch (err) {
      console.error("Chat send error:", err);
    }
  };

  return (
    <div className="cp-panel">
      <h3 className="cp-title">{title}</h3>

      <div className="cp-messages">
        {messages.length === 0 && (
          <p className="cp-empty">Aucun message. Démarrez la conversation !</p>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`cp-bubble ${msg.sender === senderRole ? "me" : "other"}`}
          >
            {msg.sender !== senderRole && (
              <span className="cp-sender-name">{msg.senderName || msg.sender}</span>
            )}
            <p>{msg.text}</p>
            {msg.time && (
              <span className="cp-time">
                {new Date(msg.time).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <form className="cp-input-wrap" onSubmit={sendMessage}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Écrire un message..."
        />
        <button type="submit" className="cp-send-btn">
          Envoyer
        </button>
      </form>
    </div>
  );
}

export default ChatPanel;