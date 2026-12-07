const supabase = require("../config/supabase");
const { randomUUID } = require("crypto");

const BUCKET = process.env.SUPABASE_BUCKET || "cvs";

const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const uploadPdf = async (buffer, userId, folder) => {
  const fileName = `${randomUUID()}.pdf`;
  const storagePath = `${folder}/${userId}/${fileName}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (error) {
    throw new Error(`Erreur stockage CV : ${error.message}`);
  }

  return storagePath;
};

// Photo de profil (JPEG, PNG ou WebP).
const uploadImage = async (buffer, userId, folder, mimeType) => {
  const extension = IMAGE_TYPES[mimeType];
  const storagePath = `${folder}/${userId}/${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Erreur stockage image : ${error.message}`);
  }

  return storagePath;
};

const createSignedUrl = async (storagePath, expiresIn = 300) => {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, expiresIn);

  if (error) {
    throw new Error(`Impossible de générer le lien CV : ${error.message}`);
  }

  return data.signedUrl;
};

const deleteFile = async (storagePath) => {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([storagePath]);

  if (error) {
    throw new Error(`Erreur suppression fichier : ${error.message}`);
  }
};

// Télécharge un fichier privé (ex. : CV à réanalyser) sous forme de Buffer.
const downloadFile = async (storagePath) => {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .download(storagePath);

  if (error || !data) {
    throw new Error(`Téléchargement impossible : ${error?.message || "fichier vide"}`);
  }

  return Buffer.from(await data.arrayBuffer());
};

const isPdf = (buffer) => {
  return (
    Buffer.isBuffer(buffer) &&
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  );
};

// Détecte le vrai type d'image à partir des premiers octets.
const detectImageType = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
};

module.exports = {
  uploadPdf,
  uploadImage,
  detectImageType,
  createSignedUrl,
  deleteFile,
  downloadFile,
  isPdf,
};