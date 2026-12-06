const mongoose = require("mongoose");

const RECOMMENDATION_MIN_LENGTH = 30;
const RECOMMENDATION_MAX_LENGTH = 2000;

const recommendationSchema = new mongoose.Schema(
  {
    // Entreprise auteure.
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Étudiant recommandé.
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Candidature qui justifie la relation entre l'entreprise et l'étudiant.
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
      required: true,
    },

    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      minlength: RECOMMENDATION_MIN_LENGTH,
      maxlength: RECOMMENDATION_MAX_LENGTH,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Une seule recommandation par candidature.
recommendationSchema.index({ application: 1 }, { unique: true });
recommendationSchema.index({ student: 1, createdAt: -1 });

module.exports = mongoose.model("Recommendation", recommendationSchema);
module.exports.RECOMMENDATION_MIN_LENGTH = RECOMMENDATION_MIN_LENGTH;
module.exports.RECOMMENDATION_MAX_LENGTH = RECOMMENDATION_MAX_LENGTH;
