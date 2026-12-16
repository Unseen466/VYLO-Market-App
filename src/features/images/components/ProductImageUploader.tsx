import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  MAX_IMAGES_PER_LISTING,
  type ImageValidationError,
  type ManagedListingImage,
} from '../types/image';

interface ProductImageUploaderProps {
  images: ManagedListingImage[];
  errors: ImageValidationError[];
  providerLabel?: string;
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveImage: (imageId: string) => void;
  onReplaceImage: (imageId: string, file: File) => void;
  onReorderImages: (fromIndex: number, toIndex: number) => void;
  onSetCoverImage: (imageId: string) => void;
  onRetryImage: (imageId: string) => void;
  onDismissError: (index: number) => void;
}

const ACCEPTED_INPUT =
  'image/jpeg,image/jpg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif';

export function ProductImageUploader({
  images,
  errors,
  onAddFiles,
  onRemoveImage,
  onReplaceImage,
  onReorderImages,
  onSetCoverImage,
  onRetryImage,
  onDismissError,
}: ProductImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const canAddMore = images.length < MAX_IMAGES_PER_LISTING;

  const handleDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFiles(false);
    if (!canAddMore) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onAddFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">Photos</h2>
        <span className="font-money text-xs font-medium tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
          {images.length}/{MAX_IMAGES_PER_LISTING}
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_INPUT}
        multiple
        onChange={(e) => {
          if (e.target.files) {
            onAddFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="sr-only"
      />

      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          if (e.target.files) {
            onAddFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="sr-only"
      />

      {images.length === 0 && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Add photos"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault();
            setIsDraggingFiles(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFiles(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDraggingFiles(false);
          }}
          onDrop={handleDropFiles}
          className={`group flex min-h-[168px] flex-col items-center justify-center rounded-2xl p-5 text-center transition-colors cursor-pointer ${
            isDraggingFiles
              ? 'bg-[#10B981]/15'
              : 'bg-[#F0F1F4] hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:hover:bg-[#25252E]'
          }`}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#111115] shadow-xs transition-transform duration-200 group-hover:scale-105 dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none">
            <ImagePlus className="h-5 w-5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
          </div>

          <p className="mt-2.5 text-sm font-semibold text-[#111115] dark:text-[#F4F4F5]">Add photos</p>

          <div
            className="mt-3 flex flex-wrap items-center justify-center gap-2 md:hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-[#111115] shadow-xs cursor-pointer hover:bg-[#ECEEF2] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:shadow-none dark:hover:bg-[#272730]"
            >
              <Camera className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
              <span>Camera</span>
            </button>
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div role="alert" className="space-y-2">
          {errors.map((err, idx) => (
            <div
              key={`${err.code}-${err.fileName}-${idx}`}
              className="flex items-start justify-between gap-3 rounded-xl bg-[#FEE2E2] px-3.5 py-2.5 text-xs text-[#991B1B] dark:bg-[#451A1A]/50 dark:text-[#FCA5A5]"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{err.message}</span>
              </div>
              <button
                type="button"
                onClick={() => onDismissError(idx)}
                aria-label="Dismiss error"
                className="shrink-0 text-[#991B1B] hover:text-[#450A0A] dark:text-[#FCA5A5] dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {images.length > 0 && (
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            if (canAddMore && draggedIndex === null) setIsDraggingFiles(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (canAddMore && draggedIndex === null) setIsDraggingFiles(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDraggingFiles(false);
          }}
          onDrop={handleDropFiles}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
        >
          {images.map((item, index) => {
            const isCover = index === 0;
            const isBusy =
              item.status === 'validating' ||
              item.status === 'processing' ||
              item.status === 'uploading';
            const isFailed = item.status === 'error';
            const isDropTarget = dragOverIndex === index && draggedIndex !== index;

            return (
              <div
                key={item.id}
                draggable={!isBusy}
                onDragStart={() => setDraggedIndex(index)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggedIndex !== null) setDragOverIndex(index);
                }}
                onDragLeave={() => {
                  if (dragOverIndex === index) setDragOverIndex(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (draggedIndex !== null && draggedIndex !== index) {
                    onReorderImages(draggedIndex, index);
                  }
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDraggedIndex(null);
                  setDragOverIndex(null);
                }}
                className={`animate-vylo-tab group relative flex flex-col overflow-hidden rounded-2xl transition-all ${
                  isDropTarget
                    ? 'bg-[#10B981]/20'
                    : isCover
                      ? 'bg-[#ECEEF2] dark:bg-[#22222A]'
                      : 'bg-[#F0F1F4] dark:bg-[#1D1D23]'
                }`}
              >
                <input
                  ref={(el) => {
                    replaceInputRefs.current[item.id] = el;
                  }}
                  type="file"
                  accept={ACCEPTED_INPUT}
                  onChange={(e) => {
                    const replacement = e.target.files?.[0];
                    if (replacement) {
                      onReplaceImage(item.id, replacement);
                      e.target.value = '';
                    }
                  }}
                  className="sr-only"
                />

                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#ECEEF2] dark:bg-[#222229]">
                  {item.thumbnailUrl || item.previewUrl ? (
                    <img
                      src={item.thumbnailUrl || item.previewUrl}
                      alt={item.fileName}
                      className={`h-full w-full object-cover transition-opacity duration-200 ${
                        isBusy ? 'opacity-50' : 'opacity-100'
                      }`}
                    />
                  ) : null}

                  {isCover && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-semibold text-[#042F2E] shadow-xs">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Cover</span>
                    </span>
                  )}

                  {isBusy && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 px-3 text-white">
                      <span className="text-[11px] font-medium">Uploading…</span>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/30">
                        <div
                          className="h-full rounded-full bg-[#10B981] transition-[width] duration-200"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {isFailed && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#2A1215]/95 p-3 text-center">
                      <AlertCircle className="h-5 w-5 text-[#F87171]" aria-hidden="true" />
                      <p className="mt-1 line-clamp-3 text-[11px] font-medium text-[#FCA5A5]">
                        {item.error ?? 'Upload failed'}
                      </p>
                      {item.file && (
                        <button
                          type="button"
                          onClick={() => onRetryImage(item.id)}
                          className="btn-tactile mt-2 inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#F4F4F5] px-3 py-1 text-[11px] font-semibold text-[#0B0B0D] cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    aria-label={`Remove ${item.fileName}`}
                    onClick={() => onRemoveImage(item.id)}
                    className="btn-tactile absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B0B0D]/80 text-[#F4F4F5] cursor-pointer hover:bg-[#DC2626] hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-1 bg-[#F5F5F7] px-1.5 py-1 dark:bg-[#16161B]">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => onReorderImages(index, index - 1)}
                      aria-label={`Move ${item.fileName} left`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#52525B] hover:bg-black/[0.06] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-white/[0.06] dark:hover:text-[#F4F4F5] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={index === images.length - 1}
                      onClick={() => onReorderImages(index, index + 1)}
                      aria-label={`Move ${item.fileName} right`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#52525B] hover:bg-black/[0.06] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-white/[0.06] dark:hover:text-[#F4F4F5] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => replaceInputRefs.current[item.id]?.click()}
                      aria-label={`Replace ${item.fileName}`}
                      title="Replace photo"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[#52525B] hover:bg-black/[0.06] hover:text-[#111115] dark:text-[#A1A1AA] dark:hover:bg-white/[0.06] dark:hover:text-[#F4F4F5] cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {!isCover && (
                      <button
                        type="button"
                        onClick={() => onSetCoverImage(item.id)}
                        aria-label={`Set ${item.fileName} as cover photo`}
                        title="Make cover"
                        className="flex h-8 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-[#059669] hover:bg-[#10B981]/15 dark:text-[#34D399] cursor-pointer"
                      >
                        <Star className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {canAddMore && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Add more photos"
              className={`flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-2xl p-3 text-center transition-colors cursor-pointer ${
                isDraggingFiles
                  ? 'bg-[#10B981]/15'
                  : 'bg-[#F0F1F4] hover:bg-[#E4E6EC] dark:bg-[#1E1E25] dark:hover:bg-[#25252E]'
              }`}
            >
              <ImagePlus className="h-5 w-5 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
              <span className="text-xs font-medium text-[#111115] dark:text-[#F4F4F5]">Add photo</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
