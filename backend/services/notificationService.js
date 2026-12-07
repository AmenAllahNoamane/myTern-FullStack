const Notification = require("../models/Notification");
const User = require("../models/User");
const { computeMatch, MATCH_PROFILE_FIELDS } = require("./matching");

const STATUS_LABELS = {
  pending: "remise en attente",
  preselected: "présélectionnée",
  accepted: "acceptée",
  rejected: "refusée",
};

const BATCH_SIZE = 500;

// Une notification ne doit jamais faire échouer l'action principale.
const safely = async (label, task) => {
  try {
    return await task();
  } catch (error) {
    console.error(`Notification « ${label} » impossible :`, error.message);
    return null;
  }
};

// L'entreprise est prévenue d'une nouvelle candidature.
const notifyNewApplication = ({ application, internship, studentName }) =>
  safely("nouvelle candidature", () =>
    Notification.create({
      recipient: application.company,
      type: "new_application",
      title: "Nouvelle candidature",
      message: `${studentName || "Un étudiant"} a postulé à votre offre « ${internship.title} ».`,
      link: `/entreprise/candidatures/${application._id}`,
      application: application._id,
      internship: internship._id,
    })
  );

// L'étudiant est prévenu du changement de statut de sa candidature.
const notifyStatusChange = ({ application, internshipTitle, status }) =>
  safely("changement de statut", () =>
    Notification.create({
      recipient: application.student,
      type: "application_status",
      title: "Mise à jour de votre candidature",
      message: `Votre candidature${
        internshipTitle ? ` à « ${internshipTitle} »` : ""
      } a été ${STATUS_LABELS[status] || "mise à jour"}.`,
      link: `/etudiant/candidatures/${application._id}`,
      application: application._id,
      internship: application.internship,
    })
  );

// Tous les étudiants actifs sont prévenus d'une nouvelle offre.
// Raison lisible pour laquelle l'offre concerne l'étudiant.
const matchReason = (match, internship) => {
  if (match.acquired.length) {
    return `elle demande ${match.acquired.slice(0, 3).join(", ")}`;
  }
  if (match.details.domain) return `elle correspond à votre domaine (${internship.domain})`;
  return `elle se trouve à ${internship.city}`;
};

/**
 * US17 : notification d'une nouvelle offre aux seuls étudiants concernés,
 * c'est-à-dire dont le domaine, la ville ou au moins une compétence
 * correspond à l'offre (critères de la fonction de score US29).
 */
const notifyNewOffer = ({ internship, companyName }) =>
  safely("nouvelle offre", async () => {
    const base = {
      type: "new_offer",
      title: "Nouvelle offre de stage",
      link: `/etudiant/offres/${internship._id}`,
      internship: internship._id,
    };
    const intro = `${companyName || "Une entreprise"} a publié « ${internship.title} » (${internship.city})`;

    const cursor = User.find({ role: "student", isActive: true })
      .select(`_id ${MATCH_PROFILE_FIELDS}`)
      .lean()
      .cursor();

    let batch = [];
    let total = 0;

    for await (const student of cursor) {
      const match = computeMatch(student.studentProfile || {}, internship);
      const concerned =
        match.acquired.length > 0 || match.details.domain > 0 || match.details.city > 0;
      if (!concerned) continue;

      batch.push({
        ...base,
        recipient: student._id,
        message: `${intro} : ${matchReason(match, internship)}. Compatibilité : ${match.score} %.`,
      });
      if (batch.length === BATCH_SIZE) {
        await Notification.insertMany(batch, { ordered: false });
        total += batch.length;
        batch = [];
      }
    }

    if (batch.length) {
      await Notification.insertMany(batch, { ordered: false });
      total += batch.length;
    }

    return total;
  });

module.exports = {
  notifyNewApplication,
  notifyStatusChange,
  notifyNewOffer,
  STATUS_LABELS,
};
