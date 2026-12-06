require("dotenv").config();
const dns = require("node:dns");

dns.setServers(["1.1.1.1", "8.8.8.8"]);
const app = require("./app");
const connectDB = require("./config/db");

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