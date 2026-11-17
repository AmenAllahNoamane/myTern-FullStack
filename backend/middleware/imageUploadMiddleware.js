const multer = require("multer");

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const fileFilter = (req, file, callback) => {
  if (!ALLOWED_TYPES.includes(file.mimetype)) {
    const error = new Error(
      "Seules les images JPEG, PNG ou WebP sont autorisées."
    );
    error.statusCode = 400;
    return callback(error);
  }
  callback(null, true);
};

const imageUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },
});

module.exports = imageUpload;
