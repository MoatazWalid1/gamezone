const express = require('express');
const multer = require('multer');
const uploadsController = require('./uploads.controller');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      const err = new Error('Only image files are allowed');
      err.status = 400;
      cb(err, false);
    }
  },
});

// Admin & Staff routes (plug in Person 3's authorize('ADMIN', 'STAFF') middleware once merged)
router.post('/products/:productId/images', upload.single('image'), uploadsController.uploadImage);
router.delete('/images/:imageId', uploadsController.deleteImage);

module.exports = router;