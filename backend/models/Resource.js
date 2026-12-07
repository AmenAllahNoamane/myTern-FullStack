const mongoose = require("mongoose");

// US35 : ressource de formation gratuite associée à une compétence.
// `skill` est le nom canonique de shared/skills.json (ex. « node.js »).
const resourceSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    source: { type: String, required: true, trim: true, maxlength: 120 },
    url: {
      type: String,
      required: true,
      trim: true,
      match: [/^https:\/\/\S+$/, "Lien https obligatoire."],
    },
    level: {
      type: String,
      enum: ["débutant", "intermédiaire", "avancé"],
      default: "débutant",
    },
    language: { type: String, enum: ["fr", "en"], default: "fr" },
    free: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false }
);

resourceSchema.index({ skill: 1, url: 1 }, { unique: true });

module.exports = mongoose.model("Resource", resourceSchema);
