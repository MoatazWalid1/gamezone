const uploadsService = require('./uploads.service');

async function uploadImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Image file is required (field name: image)' });
    }

    const isPrimary = req.body.isPrimary === 'true' || req.body.isPrimary === true;
    const image = await uploadsService.uploadProductImage(req.params.productId, req.file, {
      altText: req.body.altText,
      isPrimary,
    });

    res.status(201).json({ data: image });
  } catch (err) {
    next(err);
  }
}

async function deleteImage(req, res, next) {
  try {
    await uploadsService.deleteProductImage(req.params.imageId);
    res.json({ message: 'Image deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadImage,
  deleteImage,
};