import { describe, expect, it } from 'vitest';
import { normalizeStoredProduct } from '../../../data/marketplace';
import type { Product } from '../../../types';
import {
  assertListingImageOwnership,
  buildListingImageStoragePath,
  computeScaledDimensions,
  createLocalImageStorageProvider,
  DISPLAY_MAX_DIMENSION,
  isHeicFile,
  MAX_IMAGES_PER_LISTING,
  MAX_IMAGE_FILE_SIZE_BYTES,
  THUMBNAIL_MAX_DIMENSION,
  validateBatchCapacity,
  validateImageFile,
} from '../index';

function makeMockFile(
  name: string,
  sizeBytes: number,
  type: string
): File {
  return {
    name,
    size: sizeBytes,
    type,
    lastModified: Date.now(),
  } as unknown as File;
}

describe('VYLO Product Image Upload & Storage System', () => {
  it('accepts valid JPEG, JPG, PNG, WebP, and HEIC/HEIF image files within 15 MB', () => {
    expect(validateImageFile(makeMockFile('jacket.jpg', 450_000, 'image/jpeg'))).toBeNull();
    expect(validateImageFile(makeMockFile('mug.jpeg', 900_000, 'image/jpeg'))).toBeNull();
    expect(validateImageFile(makeMockFile('studio.png', 1_200_000, 'image/png'))).toBeNull();
    expect(validateImageFile(makeMockFile('lamp.webp', 650_000, 'image/webp'))).toBeNull();
    expect(validateImageFile(makeMockFile('iphone.heic', 2_400_000, 'image/heic'))).toBeNull();
    expect(validateImageFile(makeMockFile('camera.HEIF', 1_800_000, ''))).toBeNull();
  });

  it('detects HEIC and HEIF files by MIME type or extension', () => {
    expect(isHeicFile(makeMockFile('IMG_001.HEIC', 1000, ''))).toBe(true);
    expect(isHeicFile(makeMockFile('IMG_002.heif', 1000, 'image/heif'))).toBe(true);
    expect(isHeicFile(makeMockFile('IMG_003.jpg', 1000, 'image/jpeg'))).toBe(false);
  });

  it('rejects unsupported file formats, empty/0-byte files, and files exceeding 15 MB with clear messages', () => {
    const pdfErr = validateImageFile(makeMockFile('receipt.pdf', 10_000, 'application/pdf'));
    expect(pdfErr?.code).toBe('UNSUPPORTED_FORMAT');
    expect(pdfErr?.message).toContain('not a supported format');

    const svgErr = validateImageFile(makeMockFile('vector.svg', 5_000, 'image/svg+xml'));
    expect(svgErr?.code).toBe('UNSUPPORTED_FORMAT');

    const emptyErr = validateImageFile(makeMockFile('corrupt.jpg', 0, 'image/jpeg'));
    expect(emptyErr?.code).toBe('EMPTY_FILE');
    expect(emptyErr?.message).toContain('0 bytes');

    const oversizedErr = validateImageFile(
      makeMockFile('huge-raw.png', MAX_IMAGE_FILE_SIZE_BYTES + 1, 'image/png')
    );
    expect(oversizedErr?.code).toBe('FILE_TOO_LARGE');
    expect(oversizedErr?.message).toContain('15 MB');
  });

  it('enforces the 10-image per listing cap across single and multi-file batches without silently dropping errors', () => {
    const incoming = Array.from({ length: 6 }, (_, i) =>
      makeMockFile(`photo-${i + 1}.jpg`, 200_000, 'image/jpeg')
    );
    const { acceptedFiles, errors } = validateBatchCapacity(7, incoming, MAX_IMAGES_PER_LISTING);
    expect(acceptedFiles).toHaveLength(3);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.code).toBe('MAX_IMAGES_EXCEEDED');
    expect(errors[0]?.message).toContain('3 extra files were not added');

    const fullResult = validateBatchCapacity(10, [
      makeMockFile('extra.png', 100_000, 'image/png'),
    ]);
    expect(fullResult.acceptedFiles).toHaveLength(0);
    expect(fullResult.errors[0]?.code).toBe('MAX_IMAGES_EXCEEDED');
  });

  it('preserves aspect ratio when scaling display and thumbnail derivatives and never upscales small photos', () => {
    const landscape = computeScaledDimensions(4000, 3000, DISPLAY_MAX_DIMENSION);
    expect(landscape).toEqual({ width: 1400, height: 1050 });

    const portrait = computeScaledDimensions(2000, 4000, THUMBNAIL_MAX_DIMENSION);
    expect(portrait).toEqual({ width: 210, height: 420 });

    const smallPhoto = computeScaledDimensions(640, 480, DISPLAY_MAX_DIMENSION);
    expect(smallPhoto).toEqual({ width: 640, height: 480 });

    expect(() => computeScaledDimensions(0, 500, DISPLAY_MAX_DIMENSION)).toThrow();
  });

  it('organizes storage keys cleanly, verifies seller ownership, supports retry after failure, and cleans up abandoned uploads', async () => {
    let shouldFail = true;
    const provider = createLocalImageStorageProvider({
      simulateFailureOnName: (name) => shouldFail && name === 'flaky-upload.jpg',
    });

    expect(provider.isRemotePersistent).toBe(false);
    expect(buildListingImageStoragePath('seller-kuro', 'prod-123', 1, 'webp')).toBe(
      'listing-images/seller-kuro/prod-123/image-1.webp'
    );

    const processedMock = {
      displayDataUrl: 'data:image/webp;base64,DISPLAY',
      thumbnailDataUrl: 'data:image/webp;base64,THUMB',
      width: 1200,
      height: 1500,
      originalSizeBytes: 500_000,
      processedSizeBytes: 95_000,
      outputMimeType: 'image/webp',
      wasConvertedFromHeic: false,
    };

    const flakyFile = makeMockFile('flaky-upload.jpg', 500_000, 'image/jpeg');

    // First attempt fails cleanly
    await expect(
      provider.uploadListingImage({
        file: flakyFile,
        processed: processedMock,
        userId: 'seller-kuro',
        listingId: 'prod-123',
        imageIndex: 1,
      })
    ).rejects.toThrow('Upload interrupted');

    // Retry succeeds cleanly
    shouldFail = false;
    const record = await provider.uploadListingImage({
      file: flakyFile,
      processed: processedMock,
      userId: 'seller-kuro',
      listingId: 'prod-123',
      imageIndex: 1,
    });
    expect(record.storagePath).toBe('listing-images/seller-kuro/prod-123/image-1.webp');
    expect(await provider.getStoredImage(record.storagePath)).not.toBeNull();

    // Unauthenticated or wrong seller cannot modify/delete another seller's image
    expect(() => assertListingImageOwnership('seller-other', 'seller-kuro')).toThrow(
      'Permission denied'
    );
    await expect(
      provider.deleteListingImage(record.storagePath, 'seller-other')
    ).rejects.toThrow('Permission denied');

    // Owner cleanup removes abandoned temporary upload
    const cleaned = await provider.cleanupAbandonedUploads([record.storagePath], 'seller-kuro');
    expect(cleaned).toBe(1);
    expect(await provider.getStoredImage(record.storagePath)).toBeNull();
  });

  it('normalizes legacy single-image products into images[] and keeps first image as cover', () => {
    const legacyProduct: Product = {
      id: 'prod-legacy-1',
      sku: 'VYL-999',
      title: 'Vintage Wool Coat',
      description: 'Warm wool coat',
      category: 'Fashion & Clothing',
      categoryId: 'fashion_womenswear_outerwear',
      price: 180,
      currency: 'USD',
      condition: 'Good',
      stock: 1,
      listingStatus: 'active',
      sellerId: 'seller-atelier',
      origin: 'Lyon, France',
      image: '/assets/coat.jpg',
      materials: ['Wool'],
      keywords: ['wool', 'coat'],
      variants: ['M'],
      likes: 4,
      rating: 4.9,
      comments: [],
    };

    const normalized = normalizeStoredProduct(legacyProduct);
    expect(normalized.images).toHaveLength(1);
    expect(normalized.images?.[0]?.url).toBe('/assets/coat.jpg');
    expect(normalized.images?.[0]?.isPrimary).toBe(true);
  });
});
