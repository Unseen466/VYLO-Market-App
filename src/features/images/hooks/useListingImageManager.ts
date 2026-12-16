import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProductImage } from '../../../types';
import { processProductImage } from '../services/imageProcessing';
import {
  assertListingImageOwnership,
  imageStorageProvider,
} from '../services/imageStorage';
import { validateBatchCapacity, validateImageFile } from '../services/imageValidation';
import {
  MAX_IMAGES_PER_LISTING,
  type ImageUploadProvider,
  type ImageValidationError,
  type ManagedListingImage,
} from '../types/image';

interface UseListingImageManagerOptions {
  listingId: string;
  ownerId: string;
  initialImages?: ProductImage[];
  storageProvider?: ImageUploadProvider;
}

function toManagedExisting(img: ProductImage, index: number): ManagedListingImage {
  return {
    id: img.id,
    fileName: `Photo ${index + 1}`,
    previewUrl: img.url,
    thumbnailUrl: img.thumbnailUrl || img.url,
    storagePath: img.storagePath ?? '',
    ownerId: img.ownerId,
    status: 'ready',
    progress: 100,
    width: img.width,
    height: img.height,
    isExisting: true,
    sourceType: img.sourceType,
  };
}

export function useListingImageManager({
  listingId,
  ownerId,
  initialImages = [],
  storageProvider = imageStorageProvider,
}: UseListingImageManagerOptions) {
  const [images, setImages] = useState<ManagedListingImage[]>(() =>
    initialImages.map(toManagedExisting)
  );
  const [errors, setErrors] = useState<ImageValidationError[]>([]);

  const pendingTempPathsRef = useRef<Set<string>>(new Set());
  const deferredDeletePathsRef = useRef<Set<string>>(new Set());
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const nextIndexRef = useRef<number>(initialImages.length + 1);
  const committedRef = useRef<boolean>(false);

  // Sync if editing a different product
  useEffect(() => {
    setImages(initialImages.map(toManagedExisting));
    setErrors([]);
    pendingTempPathsRef.current.clear();
    deferredDeletePathsRef.current.clear();
    nextIndexRef.current = initialImages.length + 1;
    committedRef.current = false;
  }, [listingId, initialImages]);

  // Cleanup object URLs & abandoned temp uploads on unmount if not committed
  useEffect(() => {
    const tempSet = pendingTempPathsRef.current;
    const objUrls = objectUrlsRef.current;
    return () => {
      for (const url of objUrls) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore revoke errors
        }
      }
      if (!committedRef.current && tempSet.size > 0) {
        void storageProvider.cleanupAbandonedUploads(Array.from(tempSet), ownerId);
      }
    };
  }, [ownerId, storageProvider]);

  const runUploadPipeline = useCallback(
    async (imageId: string, file: File, imageIndex: number) => {
      try {
        setImages((prev) =>
          prev.map((item) =>
            item.id === imageId
              ? { ...item, status: 'processing', progress: 15, error: undefined }
              : item
          )
        );

        const processed = await processProductImage(file);

        setImages((prev) =>
          prev.map((item) =>
            item.id === imageId
              ? {
                  ...item,
                  status: 'uploading',
                  progress: 50,
                  previewUrl: processed.displayDataUrl,
                  thumbnailUrl: processed.thumbnailDataUrl,
                  width: processed.width,
                  height: processed.height,
                  originalSizeBytes: processed.originalSizeBytes,
                  processedSizeBytes: processed.processedSizeBytes,
                }
              : item
          )
        );

        const stored = await storageProvider.uploadListingImage({
          file,
          processed,
          userId: ownerId,
          listingId,
          imageIndex,
          onProgress: (pct) => {
            setImages((prev) =>
              prev.map((item) =>
                item.id === imageId ? { ...item, progress: Math.max(50, pct) } : item
              )
            );
          },
        });

        pendingTempPathsRef.current.add(stored.storagePath);

        setImages((prev) =>
          prev.map((item) =>
            item.id === imageId
              ? {
                  ...item,
                  status: 'ready',
                  progress: 100,
                  storagePath: stored.storagePath,
                  ownerId: stored.ownerId,
                  previewUrl: stored.displayDataUrl,
                  thumbnailUrl: stored.thumbnailDataUrl,
                  width: stored.width,
                  height: stored.height,
                  error: undefined,
                }
              : item
          )
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : `Failed to process "${file.name}".`;
        setImages((prev) =>
          prev.map((item) =>
            item.id === imageId
              ? { ...item, status: 'error', progress: 0, error: message }
              : item
          )
        );
      }
    },
    [listingId, ownerId, storageProvider]
  );

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const fileList = Array.from(incoming);
      if (fileList.length === 0) return;

      const { acceptedFiles, errors: batchErrors } = validateBatchCapacity(
        images.length,
        fileList,
        MAX_IMAGES_PER_LISTING
      );

      if (batchErrors.length > 0) {
        setErrors((prev) => [...prev, ...batchErrors]);
      }

      if (acceptedFiles.length === 0) return;

      const queuedItems: Array<{ id: string; file: File; slotIndex: number; entry: ManagedListingImage }> =
        acceptedFiles.map((file) => {
          const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const slotIndex = nextIndexRef.current++;
          let tempObjectUrl = '';
          try {
            if (typeof URL.createObjectURL === 'function') {
              tempObjectUrl = URL.createObjectURL(file);
              objectUrlsRef.current.add(tempObjectUrl);
            }
          } catch {
            tempObjectUrl = '';
          }

          return {
            id,
            file,
            slotIndex,
            entry: {
              id,
              file,
              fileName: file.name,
              previewUrl: tempObjectUrl,
              thumbnailUrl: tempObjectUrl,
              storagePath: '',
              ownerId,
              status: 'validating',
              progress: 5,
              originalSizeBytes: file.size,
              isExisting: false,
              sourceType: 'local-preview',
            },
          };
        });

      setImages((prev) => [...prev, ...queuedItems.map((q) => q.entry)]);

      for (const item of queuedItems) {
        void runUploadPipeline(item.id, item.file, item.slotIndex);
      }
    },
    [images.length, ownerId, runUploadPipeline]
  );

  const retryImage = useCallback(
    (imageId: string) => {
      const target = images.find((img) => img.id === imageId);
      if (!target || !target.file) return;
      const slotIndex = nextIndexRef.current++;
      void runUploadPipeline(imageId, target.file, slotIndex);
    },
    [images, runUploadPipeline]
  );

  const replaceImage = useCallback(
    (imageId: string, file: File) => {
      const validationError = validateImageFile(file);
      if (validationError) {
        setErrors((prev) => [...prev, validationError]);
        return;
      }

      const existing = images.find((img) => img.id === imageId);
      if (!existing) return;

      if (existing.isExisting) {
        try {
          assertListingImageOwnership(ownerId, existing.ownerId);
        } catch (err) {
          setErrors((prev) => [
            ...prev,
            {
              code: 'UPLOAD_FAILED',
              fileName: file.name,
              message: err instanceof Error ? err.message : 'Permission denied.',
            },
          ]);
          return;
        }
        if (existing.storagePath) {
          deferredDeletePathsRef.current.add(existing.storagePath);
        }
      } else if (existing.storagePath) {
        pendingTempPathsRef.current.delete(existing.storagePath);
        void storageProvider.cleanupAbandonedUploads([existing.storagePath], ownerId);
      }

      let tempObjectUrl = '';
      try {
        if (typeof URL.createObjectURL === 'function') {
          tempObjectUrl = URL.createObjectURL(file);
          objectUrlsRef.current.add(tempObjectUrl);
        }
      } catch {
        tempObjectUrl = '';
      }

      setImages((prev) =>
        prev.map((img) =>
          img.id === imageId
            ? {
                ...img,
                file,
                fileName: file.name,
                previewUrl: tempObjectUrl || img.previewUrl,
                thumbnailUrl: tempObjectUrl || img.thumbnailUrl,
                storagePath: '',
                status: 'validating',
                progress: 5,
                error: undefined,
                isExisting: false,
                sourceType: 'local-preview',
              }
            : img
        )
      );

      const slotIndex = nextIndexRef.current++;
      void runUploadPipeline(imageId, file, slotIndex);
    },
    [images, ownerId, runUploadPipeline, storageProvider]
  );

  const removeImage = useCallback(
    (imageId: string) => {
      const target = images.find((img) => img.id === imageId);
      if (!target) return;

      if (target.isExisting) {
        try {
          assertListingImageOwnership(ownerId, target.ownerId);
        } catch (err) {
          setErrors((prev) => [
            ...prev,
            {
              code: 'UPLOAD_FAILED',
              fileName: target.fileName,
              message: err instanceof Error ? err.message : 'Permission denied.',
            },
          ]);
          return;
        }
        if (target.storagePath) {
          deferredDeletePathsRef.current.add(target.storagePath);
        }
      } else if (target.storagePath) {
        pendingTempPathsRef.current.delete(target.storagePath);
        void storageProvider.cleanupAbandonedUploads([target.storagePath], ownerId);
      }

      setImages((prev) => prev.filter((img) => img.id !== imageId));
    },
    [images, ownerId, storageProvider]
  );

  const reorderImages = useCallback((fromIndex: number, toIndex: number) => {
    setImages((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const setCoverImage = useCallback((imageId: string) => {
    setImages((prev) => {
      const index = prev.findIndex((img) => img.id === imageId);
      if (index <= 0) return prev;
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      if (!picked) return prev;
      next.unshift(picked);
      return next;
    });
  }, []);

  const dismissError = useCallback((index: number) => {
    setErrors((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearErrors = useCallback(() => {
    setErrors([]);
  }, []);

  const commitSavedImages = useCallback(async (): Promise<ProductImage[]> => {
    committedRef.current = true;
    const toDelete = Array.from(deferredDeletePathsRef.current);
    deferredDeletePathsRef.current.clear();
    pendingTempPathsRef.current.clear();

    for (const path of toDelete) {
      try {
        await storageProvider.deleteListingImage(path, ownerId);
      } catch {
        // Ignore missing/non-owned cleanup gracefully after listing save
      }
    }

    return images
      .filter((img) => img.status === 'ready' && Boolean(img.previewUrl))
      .map((img, index) => ({
        id: img.id,
        url: img.previewUrl,
        thumbnailUrl: img.thumbnailUrl || img.previewUrl,
        storagePath: img.storagePath || undefined,
        ownerId: img.ownerId || ownerId,
        width: img.width,
        height: img.height,
        isPrimary: index === 0,
        sourceType: img.sourceType,
      }));
  }, [images, ownerId, storageProvider]);

  const discardUnsavedUploads = useCallback(async () => {
    const tempPaths = Array.from(pendingTempPathsRef.current);
    pendingTempPathsRef.current.clear();
    deferredDeletePathsRef.current.clear();
    if (tempPaths.length > 0) {
      await storageProvider.cleanupAbandonedUploads(tempPaths, ownerId);
    }
  }, [ownerId, storageProvider]);

  const isUploading = images.some(
    (img) =>
      img.status === 'validating' ||
      img.status === 'processing' ||
      img.status === 'uploading'
  );
  const hasFailedUploads = images.some((img) => img.status === 'error');

  return {
    images,
    errors,
    isUploading,
    hasFailedUploads,
    storageProvider,
    addFiles,
    retryImage,
    replaceImage,
    removeImage,
    reorderImages,
    setCoverImage,
    dismissError,
    clearErrors,
    commitSavedImages,
    discardUnsavedUploads,
  };
}
