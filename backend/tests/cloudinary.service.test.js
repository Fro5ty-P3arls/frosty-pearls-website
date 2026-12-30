import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgresql://user:pass@localhost:5432/testdb';
process.env.FRONTEND_URL ||= 'http://localhost:5173';
process.env.BETTER_AUTH_SECRET ||= 'a'.repeat(32);
process.env.CLOUDINARY_CLOUD_NAME ||= 'demo';
process.env.CLOUDINARY_API_KEY ||= '123456';
process.env.CLOUDINARY_API_SECRET ||= 'secret';

const {
  extractCloudinaryPublicIdFromUrl,
  deleteImageByUrl,
  uploadImage,
} = await import('../src/services/cloudinary.service.js');

test('cloudinary.service', async (t) => {
  await t.test('extracts public ID from versioned and unversioned Cloudinary URLs', () => {
    assert.equal(
      extractCloudinaryPublicIdFromUrl(
        'https://res.cloudinary.com/demo/image/upload/v1710000000/frosty-pearls/announcements/banner-123.jpg'
      ),
      'frosty-pearls/announcements/banner-123'
    );

    assert.equal(
      extractCloudinaryPublicIdFromUrl(
        'https://res.cloudinary.com/demo/image/upload/frosty-pearls/products/cake-1.webp'
      ),
      'frosty-pearls/products/cake-1'
    );
  });

  await t.test('returns null for non-Cloudinary or out-of-namespace URLs', () => {
    assert.equal(extractCloudinaryPublicIdFromUrl('https://example.com/image.png'), null);
    assert.equal(
      extractCloudinaryPublicIdFromUrl(
        'https://res.cloudinary.com/demo/image/upload/v1/other-app/img.png'
      ),
      null
    );
    assert.equal(extractCloudinaryPublicIdFromUrl(''), null);
  });

  await t.test('deleteImageByUrl safely skips non-Cloudinary URLs', async () => {
    const result = await deleteImageByUrl('https://example.com/legacy.jpg');
    assert.deepEqual(result, { deleted: false, result: 'skipped' });
  });

  await t.test('uploadImage rejects invalid folder and spoofed magic bytes', async () => {
    await assert.rejects(
      () =>
        uploadImage({
          buffer: Buffer.from('not-an-image'),
          mimetype: 'image/png',
          size: 12,
          originalname: 'bad.png',
          folder: 'invalid-folder',
        }),
      (err) => err.statusCode === 400
    );

    await assert.rejects(
      () =>
        uploadImage({
          buffer: Buffer.from('<?php echo "hi"; ?>'),
          mimetype: 'image/png',
          size: 19,
          originalname: 'shell.png',
          folder: 'gallery',
        }),
      (err) => err.statusCode === 400
    );
  });
});
