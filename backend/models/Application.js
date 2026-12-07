
const mongoose = require("mongoose");

// Copie des informations du CV utilisé au moment de la candidature.
// Le fichier lui-même reste dans Supabase Storage.
const cvSnapshotSchema = new mongoose.Schema(
  {
    storagePath: {
      type: String,
      required: true,
      trim: true,
    },

    originalName: {
      type: String,
      required: true,
      trim: true,
    },

    mimeType: {
      type: String,
      required: true,
      enum: ["application/pdf"],
    },

    size: {
      type: Number,
      required: true,
      min: 1,
    },

    source: {
      type: String,
      required: true,
      enum: ["profile", "other"],
    },
  },
  { _id: false }
);

// Lettre de motivation jointe à la candidature (selon l'offre).
const coverLetterSnapshotSchema = new mongoose.Schema(
  {
    storagePath: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, enum: ["application/pdf"] },
    size: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

// Un élément de l'historique des statuts.
const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      enum: [
        "pending",
        "preselected",
        "accepted",
        "rejected",
        "cancelled",
      ],
    },

    changedAt: {
      type: Date,
      default: Date.now,
    },

    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    // Étudiant qui a déposé la candidature.
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Offre concernée.
    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      required: true,
    },

    // Entreprise propriétaire de l'offre.
    // Cette valeur sera déterminée par le backend depuis l'offre.
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    cvSnapshot: {
      type: cvSnapshotSchema,
      required: true,
    },

    coverLetterSnapshot: {
      type: coverLetterSnapshotSchema,
      default: undefined,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "preselected",
        "accepted",
        "rejected",
        "cancelled",
      ],
      default: "pending",
      required: true,
    },

    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },

    appliedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    statusUpdatedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    // Dernier résumé IA du candidat pour cette offre (US32).
    // Outil interne de l'entreprise : jamais renvoyé à l'étudiant.
    aiSummary: {
      type: new mongoose.Schema(
        {
          pointsForts: { type: [String], default: [] },
          manques: { type: [String], default: [] },
          acquises: { type: [String], default: [] },
          manquantes: { type: [String], default: [] },
          resume: { type: String, default: "" },
          model: { type: String, default: "" },
          generatedAt: { type: Date, default: Date.now },
        },
        { _id: false }
      ),
      default: undefined,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Si l'historique est vide à la création,
// on enregistre automatiquement le statut initial.
applicationSchema.pre("validate", function () {
  if (this.isNew && this.statusHistory.length === 0 && this.student) {
    this.statusHistory.push({
      status: this.status,
      changedAt: this.appliedAt || new Date(),
      changedBy: this.student,
    });
  }
});

// Empêche un étudiant de candidater deux fois à la même offre.
applicationSchema.index(
  { student: 1, internship: 1 },
  { unique: true }
);

// Retrouver les candidatures reçues par une entreprise.
applicationSchema.index({
  company: 1,
  internship: 1,
  appliedAt: -1,
});

// Afficher l'historique des candidatures d'un étudiant.
applicationSchema.index({
  student: 1,
  appliedAt: -1,
});

module.exports = mongoose.model("Application", applicationSchema);
