export const MAX_IMAGES_PER_LISTING = 10;
export const MAX_IMAGE_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const DISPLAY_MAX_DIMENSION = 1400;
export const THUMBNAIL_MAX_DIMENSION = 420;

export const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

export const SUPPORTED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
]);

export type UploadItemStatus =
  | 'validating'
  | 'processing'
  | 'uploading'
  | 'ready'
  | 'error';

export type ImageValidationErrorCode =
  | 'UNSUPPORTED_FORMAT'
  | 'FILE_TOO_LARGE'
  | 'EMPTY_FILE'
  | 'CORRUPTED_IMAGE'
  | 'MAX_IMAGES_EXCEEDED'
  | 'UPLOAD_FAILED';

export interface ImageValidationError {
  code: ImageValidationErrorCode;
  fileName: string;
  message: string;
}

export interface ProcessedImageResult {
  displayDataUrl: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
  originalSizeBytes: number;
  processedSizeBytes: number;
  outputMimeType: string;
  wasConvertedFromHeic: boolean;
}

export interface ManagedListingImage {
  id: string;
  file?: File;
  fileName: string;
  previewUrl: string;
  thumbnailUrl: string;
  storagePath: string;
  ownerId: string;
  status: UploadItemStatus;
  progress: number;
  error?: string;
  width?: number;
  height?: number;
  originalSizeBytes?: number;
  processedSizeBytes?: number;
  isExisting?: boolean;
  sourceType: 'local-preview' | 'preset';
}

export interface StoredImageRecord {
  storagePath: string;
  ownerId: string;
  listingId: string;
  displayDataUrl: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface ImageUploadInput {
  file: File;
  processed: ProcessedImageResult;
  userId: string;
  listingId: string;
  imageIndex: number;
  onProgress?: (pct: number) => void;
}

export interface ImageUploadProvider {
  readonly mode: 'local-preview' | 'supabase';
  readonly isRemotePersistent: boolean;
  readonly providerLabel: string;
  uploadListingImage: (input: ImageUploadInput) => Promise<StoredImageRecord>;
  deleteListingImage: (storagePath: string, actingUserId: string) => Promise<void>;
  cleanupAbandonedUploads: (storagePaths: string[], actingUserId: string) => Promise<number>;
  getStoredImage: (storagePath: string) => Promise<StoredImageRecord | null>;
}
