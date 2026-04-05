require("dotenv").config();
const http = require("http");
const app = require("./src/app");
const connectDB = require("./src/config/db");

// Routes
const ProductRoutes = require("./src/routes/product.routes");
const LotRoutes = require("./src/routes/lot.routes");
const SensorDataRoutes = require("./src/routes/sensordata.routes");
const authRoutes = require("./src/routes/auth.routes");
const commandRoutes = require("./src/routes/command.routes");
const alertRoutes = require("./src/routes/alerts.routes");
const chatRoutes = require("./src/routes/chat.routes");

require("./src/edge-gateway/edgeGateway");

// Connexion MongoDB
connectDB();

// Créer le serveur HTTP
const server = http.createServer(app);

// Socket.io
const { Server } = require("socket.io");
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST"]
  }
});

// Rendre io accessible dans les routes
app.set("io", io);

// Connexion socket
io.on("connection", (socket) => {
  console.log("🟢 Client connected:", socket.id);

  // ✅ DOIT être ici, DANS le bloc connection
  socket.on("sendChatMessage", (msg) => {
    if (!msg?.room) return;
    io.emit(`chat_${msg.room}`, msg);
  });

  socket.on("disconnect", () => {
    console.log("🔴 Client disconnected:", socket.id);
  });
});

// Routes API
app.use("/api/products", ProductRoutes);
app.use("/api/lots", LotRoutes);
app.use("/api/sensordata", SensorDataRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/commands", commandRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/chat", chatRoutes);

// Lancer le serveur
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Backend server running on port ${PORT}`);
});