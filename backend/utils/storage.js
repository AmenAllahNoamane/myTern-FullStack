const supabase = require("../config/supabase");
const { randomUUID } = require("crypto");

const BUCKET = process.env.SUPABASE_BUCKET || "cvs";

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

const createSignedUrl = async (storagePath) => {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 300);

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

const isPdf = (buffer) => {
  return (
    Buffer.isBuffer(buffer) &&
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  );
};

module.exports = {
  uploadPdf,
  createSignedUrl,
  deleteFile,
  isPdf,
};