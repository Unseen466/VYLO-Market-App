import {
  MAX_IMAGES_PER_LISTING,
  MAX_IMAGE_FILE_SIZE_BYTES,
  SUPPORTED_IMAGE_EXTENSIONS,
  SUPPORTED_IMAGE_MIME_TYPES,
  type ImageValidationError,
} from '../types/image';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] ?? '' : '';
}

export function isHeicFile(file: Pick<File, 'name' | 'type'>): boolean {
  const ext = getFileExtension(file.name);
  const type = file.type.toLowerCase();
  return type === 'image/heic' || type === 'image/heif' || ext === 'heic' || ext === 'heif';
}

export function validateImageFile(
  file: Pick<File, 'name' | 'type' | 'size'>
): ImageValidationError | null {
  const ext = getFileExtension(file.name);
  const mime = file.type.toLowerCase();

  const mimeSupported = mime ? SUPPORTED_IMAGE_MIME_TYPES.has(mime) : false;
  const extSupported = ext ? SUPPORTED_IMAGE_EXTENSIONS.has(ext) : false;

  if (!mimeSupported && !extSupported) {
    return {
      code: 'UNSUPPORTED_FORMAT',
      fileName: file.name,
      message: `"${file.name}" is not a supported format. Use JPEG, JPG, PNG, WebP, or HEIC/HEIF.`,
    };
  }

  if (file.size <= 0) {
    return {
      code: 'EMPTY_FILE',
      fileName: file.name,
      message: `"${file.name}" appears to be empty or corrupted (0 bytes).`,
    };
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    return {
      code: 'FILE_TOO_LARGE',
      fileName: file.name,
      message: `"${file.name}" (${formatBytes(file.size)}) exceeds the 15 MB per-image limit.`,
    };
  }

  return null;
}

export function validateBatchCapacity(
  existingCount: number,
  incomingFiles: File[],
  maxImages: number = MAX_IMAGES_PER_LISTING
): { acceptedFiles: File[]; errors: ImageValidationError[] } {
  const errors: ImageValidationError[] = [];
  const availableSlots = Math.max(0, maxImages - existingCount);

  if (availableSlots === 0 && incomingFiles.length > 0) {
    errors.push({
      code: 'MAX_IMAGES_EXCEEDED',
      fileName: incomingFiles[0]?.name ?? 'Batch',
      message: `Maximum ${maxImages} photos allowed per listing. Remove an existing photo before adding more.`,
    });
    return { acceptedFiles: [], errors };
  }

  const withinLimit = incomingFiles.slice(0, availableSlots);
  if (incomingFiles.length > availableSlots) {
    const skippedCount = incomingFiles.length - availableSlots;
    errors.push({
      code: 'MAX_IMAGES_EXCEEDED',
      fileName: incomingFiles[availableSlots]?.name ?? 'Extra photos',
      message: `Only ${availableSlots} more ${availableSlots === 1 ? 'photo' : 'photos'} can be added (max ${maxImages} per listing). ${skippedCount} extra ${skippedCount === 1 ? 'file was' : 'files were'} not added.`,
    });
  }

  const acceptedFiles: File[] = [];
  for (const file of withinLimit) {
    const fileError = validateImageFile(file);
    if (fileError) {
      errors.push(fileError);
    } else {
      acceptedFiles.push(file);
    }
  }

  return { acceptedFiles, errors };
}
