require("dotenv").config();
require("dotenv").config();


const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const { connectDB } = require("./config/db");
require("./mqtt/mqttClient");
async function start() {
  await connectDB(process.env.MONGO_URI);

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: "*" } });

  global.io = io;

  io.on("connection", (socket) => {
    console.log("🟢 Client WebSocket connecté");

    // Chat : rejoindre la room d'un transporteur
    socket.on("joinChat", (transporterId) => {
      socket.join(`chat_${transporterId}`);
    });

    // Chat : envoyer un message
    socket.on("sendMessage", ({ transporterId, message, sender }) => {
      const msg = { sender, message, time: new Date().toISOString() };
      io.to(`chat_${transporterId}`).emit("newMessage", msg);
    });
  });

  server.listen(process.env.PORT, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${process.env.PORT}`);
  });
}

start();
