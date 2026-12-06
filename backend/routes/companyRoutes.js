const express = require("express");
const router = express.Router();

const { getPublicCompany } = require("../controllers/companyController");

// Page publique d'une entreprise : aucune connexion requise.
router.get("/:id", getPublicCompany);

module.exports = router;
