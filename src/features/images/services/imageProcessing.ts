import {
  DISPLAY_MAX_DIMENSION,
  THUMBNAIL_MAX_DIMENSION,
  type ProcessedImageResult,
} from '../types/image';
import { isHeicFile } from './imageValidation';

export function computeScaledDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxDimension: number
): { width: number; height: number } {
  if (sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error('Image has invalid dimensions.');
  }
  const longestEdge = Math.max(sourceWidth, sourceHeight);
  // Never upscale small images
  if (longestEdge <= maxDimension) {
    return { width: Math.round(sourceWidth), height: Math.round(sourceHeight) };
  }
  const scale = maxDimension / longestEdge;
  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

async function convertHeicBlobToJpeg(blob: Blob): Promise<Blob> {
  const heicModule = await import('heic2any');
  const heic2any = heicModule.default;
  const converted = await heic2any({
    blob,
    toType: 'image/jpeg',
    quality: 0.92,
  });
  return Array.isArray(converted) ? (converted[0] ?? blob) : converted;
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        reject(new Error('Corrupted image: zero pixel dimensions.'));
        return;
      }
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Corrupted or unreadable image file.'));
    };
    img.src = url;
  });
}

function renderDerivativeDataUrl(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
  quality: number
): { dataUrl: string; mimeType: string; width: number; height: number } {
  const { width, height } = computeScaledDimensions(srcWidth, srcHeight, maxDimension);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser 2D canvas context unavailable for image processing.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Drawing onto canvas strips all EXIF, GPS, and camera metadata from output derivatives
  ctx.drawImage(source, 0, 0, width, height);

  const webpDataUrl = canvas.toDataURL('image/webp', quality);
  if (webpDataUrl.startsWith('data:image/webp')) {
    return { dataUrl: webpDataUrl, mimeType: 'image/webp', width, height };
  }

  const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
  return { dataUrl: jpegDataUrl, mimeType: 'image/jpeg', width, height };
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.round((base64.length * 3) / 4);
}

export async function processProductImage(file: File): Promise<ProcessedImageResult> {
  let workingBlob: Blob = file;
  let wasConvertedFromHeic = false;

  if (isHeicFile(file)) {
    try {
      // Try native browser decode first (works on Safari/macOS/iOS)
      if (typeof createImageBitmap === 'function') {
        const testBitmap = await createImageBitmap(file);
        testBitmap.close();
      } else {
        await loadImageElement(file);
      }
    } catch {
      try {
        workingBlob = await convertHeicBlobToJpeg(file);
        wasConvertedFromHeic = true;
      } catch {
        throw new Error(
          `Could not convert HEIC/HEIF photo "${file.name}". Ensure the file is a valid image or export as JPEG/PNG.`
        );
      }
    }
  }

  let bitmap: ImageBitmap | null = null;
  let imgEl: HTMLImageElement | null = null;
  let srcWidth = 0;
  let srcHeight = 0;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(workingBlob);
      srcWidth = bitmap.width;
      srcHeight = bitmap.height;
    } else {
      imgEl = await loadImageElement(workingBlob);
      srcWidth = imgEl.naturalWidth;
      srcHeight = imgEl.naturalHeight;
    }
  } catch {
    throw new Error(`"${file.name}" is corrupted or cannot be decoded as an image.`);
  }

  try {
    const source: CanvasImageSource = bitmap ?? (imgEl as HTMLImageElement);
    const display = renderDerivativeDataUrl(
      source,
      srcWidth,
      srcHeight,
      DISPLAY_MAX_DIMENSION,
      0.86
    );
    const thumb = renderDerivativeDataUrl(
      source,
      srcWidth,
      srcHeight,
      THUMBNAIL_MAX_DIMENSION,
      0.8
    );

    return {
      displayDataUrl: display.dataUrl,
      thumbnailDataUrl: thumb.dataUrl,
      width: display.width,
      height: display.height,
      originalSizeBytes: file.size,
      processedSizeBytes: estimateDataUrlBytes(display.dataUrl),
      outputMimeType: display.mimeType,
      wasConvertedFromHeic,
    };
  } finally {
    if (bitmap) {
      bitmap.close();
    }
  }
}
