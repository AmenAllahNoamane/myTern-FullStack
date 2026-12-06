const nodemailer = require("nodemailer");

let transporter = null;

// Transport SMTP configuré par variables d'environnement.
// Sans SMTP_HOST (développement), les emails sont affichés dans la console.
const createTransport = () => {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("SMTP_HOST est manquant dans le fichier .env");
  }

  return nodemailer.createTransport({ jsonTransport: true });
};

const getTransport = () => {
  if (!transporter) transporter = createTransport();
  return transporter;
};

// Permet de remplacer le transport (tests).
const setTransport = (customTransport) => {
  transporter = customTransport;
};

const sendMail = async ({ to, subject, text, html }) => {
  const info = await getTransport().sendMail({
    from: process.env.EMAIL_FROM || "myTern <no-reply@mytern.local>",
    to,
    subject,
    text,
    html,
  });

  if (!process.env.SMTP_HOST && process.env.NODE_ENV !== "test") {
    console.info(`[email] ${subject} → ${to}\n${text}`);
  }

  return info;
};

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const buildPasswordResetEmail = ({ fullName, resetUrl, expiresInMinutes }) => {
  const name = escapeHtml(fullName || "");
  const url = escapeHtml(resetUrl);

  return {
    subject: "Réinitialisation de votre mot de passe myTern",
    text: [
      `Bonjour ${fullName || ""},`,
      "",
      "Vous avez demandé à réinitialiser le mot de passe de votre compte myTern.",
      `Ouvrez ce lien pour choisir un nouveau mot de passe (valable ${expiresInMinutes} minutes) :`,
      resetUrl,
      "",
      "Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email : votre mot de passe reste inchangé.",
      "",
      "L'équipe myTern",
    ].join("\n"),
    html: `<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:24px;background:#f7f3ec;font-family:Arial,sans-serif;color:#1a1a1a">
    <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
      <tr><td>
        <h1 style="margin:0 0 16px;font-size:22px;color:#173b57">Réinitialisation du mot de passe</h1>
        <p>Bonjour ${name},</p>
        <p>Vous avez demandé à réinitialiser le mot de passe de votre compte myTern.</p>
        <p style="margin:28px 0">
          <a href="${url}" style="background:#173b57;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:999px;font-weight:bold">Choisir un nouveau mot de passe</a>
        </p>
        <p style="font-size:13px;color:#6b7280">Ce lien est valable ${expiresInMinutes} minutes et ne peut être utilisé qu'une seule fois.</p>
        <p style="font-size:13px;color:#6b7280">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email : votre mot de passe reste inchangé.</p>
        <p style="margin-top:28px">L'équipe myTern</p>
      </td></tr>
    </table>
  </body>
</html>`,
  };
};

const sendPasswordResetEmail = ({ to, fullName, resetUrl, expiresInMinutes }) =>
  sendMail({
    to,
    ...buildPasswordResetEmail({ fullName, resetUrl, expiresInMinutes }),
  });

module.exports = {
  sendMail,
  sendPasswordResetEmail,
  buildPasswordResetEmail,
  setTransport,
};
