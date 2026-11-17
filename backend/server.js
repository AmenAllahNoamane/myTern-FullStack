require("dotenv").config();
const dns = require("node:dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const cvRoutes = require("./routes/cvRoutes");
const internshipRoutes = require("./routes/internshipRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const profileRoutes = require("./routes/profileRoutes");

const errorHandler = require("./middleware/errorMiddleware");

const app = express();

// Middlewares généraux.
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "1mb" }));

// Route de vérification.
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Bienvenue sur l'API myTern !",
    status: "running",
  });
});

// Routes API.
app.use("/api/auth", authRoutes);
app.use("/api/cv", cvRoutes);
app.use("/api/internships", internshipRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/profile", profileRoutes);

// Route inconnue.
app.use((req, res) => {
  res.status(404).json({
    message: "Route introuvable.",
  });
});

// Gestion centralisée des erreurs.
app.use(errorHandler);

// Démarrage après connexion à MongoDB.
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET est manquant dans le fichier .env");
    }

    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Serveur myTern démarré sur http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Erreur de démarrage :", error.message);
    process.exit(1);
  }
};

startServer();