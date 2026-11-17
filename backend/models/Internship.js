
const mongoose = require("mongoose");

const internshipSchema = new mongoose.Schema(
  {
    // Entreprise qui a publié l'offre.
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    missions: {
      type: [String],
      default: [],
    },

    requirements: {
      type: [String],
      default: [],
    },

    requiredSkills: {
      type: [String],
      default: [],
    },

    // Exemples : PFE, stage d'été, stage d'observation.
    // Les valeurs seront harmonisées dans l'application.
    type: {
      type: String,
      required: true,
      trim: true,
    },

    domain: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    durationValue: {
      type: Number,
      required: true,
      min: 1,
    },

    durationUnit: {
      type: String,
      required: true,
      enum: ["week", "month"],
    },

    deadline: {
      type: Date,
      required: true,
    },

    // Lettre de motivation : non demandée, facultative ou obligatoire.
    coverLetter: {
      type: String,
      enum: ["none", "optional", "required"],
      default: "optional",
    },

    // Une offre est active par défaut à sa publication.
    status: {
      type: String,
      enum: ["active", "closed"],
      default: "active",
      required: true,
    },

    publishedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Pour retrouver rapidement les offres d'une entreprise.
internshipSchema.index({ company: 1, createdAt: -1 });

// Pour afficher les offres actives les plus récentes.
internshipSchema.index({ status: 1, publishedAt: -1 });

// Pour les filtres combinables.
internshipSchema.index({
  status: 1,
  city: 1,
  type: 1,
  domain: 1,
});

// Pour rechercher par compétences.
internshipSchema.index({ requiredSkills: 1 });

module.exports = mongoose.model("Internship", internshipSchema);
