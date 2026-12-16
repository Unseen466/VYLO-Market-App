import type {
  ImageUploadInput,
  ImageUploadProvider,
  StoredImageRecord,
} from '../types/image';

const IDB_NAME = 'vylo_local_images_db';
const IDB_VERSION = 1;
const STORE_NAME = 'listing_images';

/** Fallback in-memory store for non-IndexedDB environments (e.g. unit tests) */
const memoryStore = new Map<string, StoredImageRecord>();

export function buildListingImageStoragePath(
  userId: string,
  listingId: string,
  imageIndex: number,
  extension = 'webp'
): string {
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeListing = listingId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `listing-images/${safeUser}/${safeListing}/image-${imageIndex}.${extension}`;
}

export function assertListingImageOwnership(
  actingUserId: string,
  imageOwnerId: string
): void {
  if (!actingUserId || !imageOwnerId || actingUserId !== imageOwnerId) {
    throw new Error(
      'Permission denied: you do not own this listing image and cannot modify or delete it.'
    );
  }
}

function openImageDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'storagePath' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut(record: StoredImageRecord): Promise<void> {
  memoryStore.set(record.storagePath, record);
  const db = await openImageDb();
  if (!db) return;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save image in local IndexedDB.'));
  });
}

async function idbGet(storagePath: string): Promise<StoredImageRecord | null> {
  const mem = memoryStore.get(storagePath);
  if (mem) return mem;

  const db = await openImageDb();
  if (!db) return null;

  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(storagePath);
    req.onsuccess = () => resolve((req.result as StoredImageRecord | undefined) ?? null);
    req.onerror = () => resolve(null);
  });
}

async function idbDelete(storagePath: string): Promise<void> {
  memoryStore.delete(storagePath);
  const db = await openImageDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(storagePath);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Local Browser Storage Provider (IndexedDB + in-memory cache).
 *
 * NOTE: No Supabase Storage or remote cloud backend is configured in this repository yet.
 * When Supabase Storage is connected, swap this provider implementation with a Supabase adapter
 * writing to the `listing-images/{user_id}/{listing_id}/image-{n}.webp` bucket with RLS ownership policies.
 */
export function createLocalImageStorageProvider(options?: {
  simulateFailureOnName?: (fileName: string) => boolean;
}): ImageUploadProvider {
  return {
    mode: 'local-preview',
    isRemotePersistent: false,
    providerLabel: 'Local Browser Storage (IndexedDB preview — not uploaded to a remote server)',

    async uploadListingImage(input: ImageUploadInput): Promise<StoredImageRecord> {
      const { file, processed, userId, listingId, imageIndex, onProgress } = input;
      if (!userId) {
        throw new Error('Authentication required: select a seller account before uploading photos.');
      }

      onProgress?.(35);
      await delay(60);

      if (options?.simulateFailureOnName?.(file.name)) {
        throw new Error(`Upload interrupted for "${file.name}". Please retry.`);
      }

      const ext = processed.outputMimeType === 'image/jpeg' ? 'jpg' : 'webp';
      const storagePath = buildListingImageStoragePath(userId, listingId, imageIndex, ext);

      onProgress?.(75);

      const record: StoredImageRecord = {
        storagePath,
        ownerId: userId,
        listingId,
        displayDataUrl: processed.displayDataUrl,
        thumbnailDataUrl: processed.thumbnailDataUrl,
        width: processed.width,
        height: processed.height,
        createdAt: new Date().toISOString(),
      };

      await idbPut(record);
      onProgress?.(100);
      return record;
    },

    async deleteListingImage(storagePath: string, actingUserId: string): Promise<void> {
      const existing = await idbGet(storagePath);
      if (existing) {
        assertListingImageOwnership(actingUserId, existing.ownerId);
      }
      await idbDelete(storagePath);
    },

    async cleanupAbandonedUploads(storagePaths: string[], actingUserId: string): Promise<number> {
      let cleaned = 0;
      for (const path of storagePaths) {
        try {
          const existing = await idbGet(path);
          if (existing) {
            assertListingImageOwnership(actingUserId, existing.ownerId);
            await idbDelete(path);
            cleaned++;
          }
        } catch {
          // Skip unauthorized or missing temp paths
        }
      }
      return cleaned;
    },

    async getStoredImage(storagePath: string): Promise<StoredImageRecord | null> {
      return idbGet(storagePath);
    },
  };
}

export const imageStorageProvider: ImageUploadProvider = createLocalImageStorageProvider();
