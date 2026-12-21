const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      const error = new Error('Image must be JPEG, PNG, or WebP');
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  }
});

function uploadItemImage(req, res, next) {
  upload.single('image')(req, res, (error) => {
    if (!error) {
      return next();
    }
    if (error instanceof multer.MulterError) {
      error.status = 400;
      error.message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Image must be 5 MB or smaller'
        : 'Invalid image upload';
    }
    return next(error);
  });
}

module.exports = uploadItemImage;
