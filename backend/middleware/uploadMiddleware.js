const multer = require("multer");

const maxSize = Number(process.env.MAX_CV_SIZE) || 5 * 1024 * 1024;

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
  if (
    file.mimetype !== "application/pdf" ||
    !file.originalname.toLowerCase().endsWith(".pdf")
  ) {
    return callback(new Error("Seuls les fichiers PDF sont autorisés."));
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxSize,
    files: 1,
  },
});

module.exports = upload;