require("dotenv").config();


const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const { connectDB } = require("./config/db");
const Message = require("./models/Message");
require("./mqtt/mqttClient");
async function start() {
  await connectDB(process.env.MONGO_URI);

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: "*" } });

  global.io = io;

  io.on("connection", (socket) => {
    console.log("🟢 Client WebSocket connecté");

    // Chat : rejoindre la room d'un transporteur + envoyer l'historique
    socket.on("joinChat", async (transporterId) => {
      socket.join(`chat_${transporterId}`);
      try {
        const history = await Message.find({ transporterId })
          .sort({ createdAt: 1 })
          .limit(100);
        const formatted = history.map((m) => ({
          sender:  m.sender,
          message: m.message,
          time:    m.createdAt.toISOString(),
        }));
        socket.emit("chatHistory", formatted);
      } catch (err) {
        console.error("Erreur chargement historique chat:", err);
      }
    });

    // Chat : envoyer un message + sauvegarder en DB
    socket.on("sendMessage", async ({ transporterId, message, sender }) => {
      try {
        const saved = await Message.create({ transporterId, sender, message });
        const msg = { sender, message, time: saved.createdAt.toISOString() };
        io.to(`chat_${transporterId}`).emit("newMessage", msg);
      } catch (err) {
        console.error("Erreur sauvegarde message:", err);
      }
    });
  });

  server.listen(process.env.PORT, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${process.env.PORT}`);
  });
}

start();
