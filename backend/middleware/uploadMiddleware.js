const multer = require("multer");

const maxSize = Number(process.env.MAX_CV_SIZE) || 5 * 1024 * 1024;

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
  if (
    file.mimetype !== "application/pdf" ||
    !file.originalname.toLowerCase().endsWith(".pdf")
  ) {
    // US05 : erreur 400 avec un message clair (et non une erreur 500).
    const error = new Error("Seuls les fichiers PDF sont autorisés.");
    error.statusCode = 400;
    return callback(error);
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxSize,
    files: 2,
  },
});

module.exports = upload;