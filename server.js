require("dotenv").config();
// server.js
const app = require("./src/app");
const connectDB = require("./src/config/db");
const ProductRoutes = require("./src/routes/product.routes");
const LotRoutes = require("./src/routes/lot.routes");
const SensorDataRoutes = require("./src/routes/sensordata.routes");
const authRoutes = require("./src/routes/auth.routes");

const PORT = process.env.PORT || 5000;

// connect to database
connectDB();

// Lancer le serveur
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Ajouter les routes après le serveur
app.use("/api/products", ProductRoutes);
app.use("/api/lots", LotRoutes);
app.use("/api/sensordata", SensorDataRoutes);
app.use("/api/auth", authRoutes);
