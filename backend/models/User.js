
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// CV stocké dans un bucket privé Supabase.
// On conserve uniquement les métadonnées et le chemin du fichier.
const cvSchema = new mongoose.Schema(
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
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

// Informations complémentaires de l'étudiant.
const studentProfileSchema = new mongoose.Schema(
  {
    currentCv: {
      type: cvSchema,
      default: null,
    },
    skills: {
      type: [String],
      default: [],
    },
    // Offres mises en favori par l'étudiant.
    favorites: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Internship" }],
      default: [],
    },
    // Chemin de la photo de profil dans Supabase Storage.
    avatarPath: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, maxlength: 20, default: "" },
    address: { type: String, trim: true, maxlength: 200, default: "" },
    city: { type: String, trim: true, maxlength: 80, default: "" },
    birthDate: { type: Date, default: null },
    university: { type: String, trim: true, maxlength: 150, default: "" },
    studyLevel: { type: String, trim: true, maxlength: 80, default: "" },
    fieldOfStudy: { type: String, trim: true, maxlength: 120, default: "" },
    linkedinUrl: { type: String, trim: true, maxlength: 200, default: "" },
    bio: { type: String, trim: true, maxlength: 600, default: "" },

    // --- Analyse du CV par le cv-service (US28 / US06) ---
    // `skills` reste la liste utilisée partout (profil, matching, entreprise).
    // Les compétences extraites y sont fusionnées sans écraser les ajouts
    // manuels ; celles que l'étudiant a supprimées sont mémorisées dans
    // `dismissedSkills` (formes normalisées) pour ne pas revenir à la
    // réanalyse suivante.
    extractedSkills: { type: [String], default: [] },
    unknownSkills: { type: [String], default: [] },
    dismissedSkills: { type: [String], default: [] },
    // Texte extrait du CV : jamais renvoyé au client (voir toJSON).
    cvText: { type: String, default: "" },
    cvDomain: { type: String, trim: true, default: "" },
    cvCity: { type: String, trim: true, default: "" },
    cvEducation: { type: String, trim: true, default: "" },
    analysisStatus: {
      type: String,
      enum: ["none", "pending", "done", "failed"],
      default: "none",
    },
    analysisSource: {
      type: String,
      enum: ["", "llm", "dictionary"],
      default: "",
    },
    analysisMessage: { type: String, trim: true, default: "" },
    analyzedAt: { type: Date, default: null },
  },
  { _id: false }
);

// Informations complémentaires de l'entreprise.
const companyProfileSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    sector: {
      type: String,
      trim: true,
      default: "",
    },
    size: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
    website: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    logoPath: {
      type: String,
      trim: true,
      default: "",
    },
    phone: { type: String, trim: true, maxlength: 20, default: "" },
    address: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },

    role: {
      type: String,
      required: true,
      enum: ["student", "company"],
    },

    studentProfile: {
      type: studentProfileSchema,
      default: undefined,
    },

    companyProfile: {
      type: companyProfileSchema,
      default: undefined,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Réinitialisation du mot de passe : seule l'empreinte SHA-256
    // du jeton est conservée, jamais le jeton lui-même.
    passwordResetTokenHash: {
      type: String,
      select: false,
    },

    passwordResetExpires: {
      type: Date,
      select: false,
    },

    // Les sessions ouvertes avant cette date sont invalidées.
    passwordChangedAt: {
      type: Date,
    },

    // Déconnexion (US02) : les jetons émis avant cette date sont refusés.
    sessionsRevokedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        if (ret.studentProfile) delete ret.studentProfile.cvText;
        return ret;
      },
    },
    toObject: {
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
  }
);

// Vérification de la cohérence entre le rôle et le profil.
userSchema.pre("validate", function () {
  if (this.role === "student") {
    if (this.companyProfile) {
      this.invalidate(
        "companyProfile",
        "Un compte étudiant ne peut pas avoir un profil entreprise."
      );
    }

    if (!this.studentProfile) {
      this.studentProfile = {};
    }
  }

  if (this.role === "company") {
    if (this.studentProfile) {
      this.invalidate(
        "studentProfile",
        "Un compte entreprise ne peut pas avoir un profil étudiant."
      );
    }

    if (!this.companyProfile) {
      this.companyProfile = {};
    }

    if (
      !this.companyProfile.companyName ||
      !this.companyProfile.companyName.trim()
    ) {
      this.invalidate(
        "companyProfile.companyName",
        "Le nom de l'entreprise est obligatoire."
      );
    }
  }
});

// Hachage automatique du mot de passe avant sauvegarde.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.index({ passwordResetTokenHash: 1 }, { sparse: true });

// Méthode utilisée lors de la connexion.
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
