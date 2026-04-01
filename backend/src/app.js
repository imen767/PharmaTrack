const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const authRoutes = require("./routes/auth.routes");
const productRoutes = require("./routes/productRoutes");
const lotRoutes = require("./routes/lotRoutes");
const seuilRoutes = require("./routes/seuilRoutes");
const capteurRoutes = require("./routes/capteurRoutes");
const donneeCapteurRoutes = require("./routes/donneeCapteurRoutes");
const alertRoutes = require("./routes/alertRoutes");
const transportRoutes = require("./routes/transportRoutes");
const commandeRoutes = require("./routes/commandeRoutes");
const app = express();

app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(morgan("dev"));
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/lots", lotRoutes);
app.use("/api/seuils", seuilRoutes);
app.use("/api/capteurs", capteurRoutes);
app.use("/api/donnees", donneeCapteurRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api", transportRoutes);
app.use("/api/commandes", commandeRoutes);
app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

module.exports = app;
