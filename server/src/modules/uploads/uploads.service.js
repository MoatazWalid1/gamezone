const cloudinary = require('../../lib/cloudinary');
const prisma = require('../../lib/prisma');

function uploadBufferToCloudinary(buffer, folder = 'gamezone/products') {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function uploadProductImage(productId, file, { altText, isPrimary = false } = {}) {
  const product = await prisma.product.findUnique({ where: { id: Number(productId) } });
  if (!product) {
    const err = new Error('Product not found');
    err.status = 404;
    throw err;
  }

  const uploaded = await uploadBufferToCloudinary(file.buffer);

  if (isPrimary) {
    await prisma.productImage.updateMany({
      where: { productId: Number(productId) },
      data: { isPrimary: false },
    });
  }

  const imageRecord = await prisma.productImage.create({
    data: {
      productId: Number(productId),
      url: uploaded.secure_url,
      altText: altText || product.name,
      isPrimary: Boolean(isPrimary),
    },
  });

  return imageRecord;
}

async function deleteProductImage(imageId) {
  const image = await prisma.productImage.findUnique({ where: { id: Number(imageId) } });
  if (!image) {
    const err = new Error('Image not found');
    err.status = 404;
    throw err;
  }

  await prisma.productImage.delete({ where: { id: Number(imageId) } });
  return { deleted: true, id: Number(imageId) };
}

module.exports = {
  uploadProductImage,
  deleteProductImage,
};