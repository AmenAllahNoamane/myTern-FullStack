const mongoose = require("mongoose");

const NOTIFICATION_TYPES = [
  "application_status",
  "new_offer",
  "new_application",
];

const notificationSchema = new mongoose.Schema(
  {
    // Destinataire de la notification.
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      required: true,
      enum: NOTIFICATION_TYPES,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    // Chemin de l'application vers l'élément concerné.
    link: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Application",
    },

    internship: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Internship",
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Liste paginée et compteur des non-lues d'un utilisateur.
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, readAt: 1 });

// Les notifications sont conservées 180 jours.
notificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 180 }
);

module.exports = mongoose.model("Notification", notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
