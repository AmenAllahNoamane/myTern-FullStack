const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const cvRoutes = require("./routes/cvRoutes");
const internshipRoutes = require("./routes/internshipRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const profileRoutes = require("./routes/profileRoutes");
const companyRoutes = require("./routes/companyRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const insightRoutes = require("./routes/insightRoutes");
const resourceRoutes = require("./routes/resourceRoutes");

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
app.use("/api/companies", companyRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/insights", insightRoutes);
app.use("/api/resources", resourceRoutes);

// Route inconnue.
app.use((req, res) => {
  res.status(404).json({
    message: "Route introuvable.",
  });
});

// Gestion centralisée des erreurs.
app.use(errorHandler);

module.exports = app;
