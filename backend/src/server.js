require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const { connectDB } = require("./config/db");

async function start() {
  await connectDB(process.env.MONGO_URI);

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: "*" } });

  io.on("connection", () => {
    console.log("🟢 Client WebSocket connecté");
  });

  server.listen(process.env.PORT, () => {
    console.log(`🚀 Serveur lancé sur http://localhost:${process.env.PORT}`);
  });
}

start();
