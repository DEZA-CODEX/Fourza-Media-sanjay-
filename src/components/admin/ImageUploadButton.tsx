import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Loader2, Upload, UploadCloud } from 'lucide-react';
import {
  IMAGE_ACCEPT_ATTR,
  uploadAdminImages,
  type MediaFolder,
  type UploadedMediaFile,
} from '../../lib/mediaUpload';

type ImageUploadButtonProps = {
  folder: MediaFolder;
  multiple?: boolean;
  label?: string;
  variant?: 'primary' | 'secondary' | 'compact';
  className?: string;
  onUploaded: (files: UploadedMediaFile[]) => void;
  onError?: (message: string) => void;
};

export function ImageUploadButton({
  folder,
  multiple = false,
  label,
  variant = 'secondary',
  className = '',
  onUploaded,
  onError,
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    setUploading(true);
    setProgress({ done: 0, total: files.length });

    try {
      const result = await uploadAdminImages(files, folder, (done, total) => {
        setProgress({ done, total });
      });
      if (result.uploaded.length > 0) {
        onUploaded(result.uploaded);
      }
      if (result.errors.length > 0) {
        onError?.(result.errors.join(' '));
      }
    } finally {
      setUploading(false);
      setProgress(null);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFiles(event.target.files);
  };

  const baseStyle =
    variant === 'primary'
      ? 'inline-flex cursor-pointer items-center justify-center gap-2 bg-brand px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-black transition-colors hover:bg-white disabled:cursor-wait disabled:opacity-60'
      : variant === 'compact'
        ? 'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 border border-brand/45 bg-brand/10 px-2.5 py-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-brand transition-colors hover:bg-brand hover:text-black disabled:cursor-wait disabled:opacity-60'
        : 'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border border-brand/60 bg-brand/10 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-brand transition-colors hover:bg-brand hover:text-black disabled:cursor-wait disabled:opacity-60';

  const defaultLabel = multiple ? 'Upload Images' : variant === 'compact' ? 'Upload' : 'Upload Image';
  const activeText = uploading
    ? progress && progress.total > 1
      ? `Uploading ${Math.min(progress.done + 1, progress.total)}/${progress.total}...`
      : 'Uploading...'
    : (label ?? defaultLabel);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT_ATTR}
        multiple={multiple}
        onChange={onChange}
        className="hidden"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className={`${baseStyle} ${className}`}
      >
        {uploading ? (
          <Loader2 className={variant === 'compact' ? 'h-3 w-3 animate-spin' : 'h-3.5 w-3.5 animate-spin'} />
        ) : (
          <Upload className={variant === 'compact' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        )}
        <span>{activeText}</span>
      </button>
    </>
  );
}

type ImageDropZoneProps = {
  folder: MediaFolder;
  multiple?: boolean;
  title?: string;
  hint?: string;
  onUploaded: (files: UploadedMediaFile[]) => void;
  onError?: (message: string) => void;
};

export function ImageDropZone({
  folder,
  multiple = true,
  title = 'Upload images directly from your device',
  hint = 'Drag & drop JPG, PNG, WebP, AVIF, or GIF (up to 20 MB each) — or click to browse.',
  onUploaded,
  onError,
}: ImageDropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  const processFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0 || uploading) return;
    const selected = multiple ? Array.from(files) : [Array.from(files)[0]];
    setUploading(true);
    setProgress({ done: 0, total: selected.length });

    try {
      const result = await uploadAdminImages(selected, folder, (done, total) => {
        setProgress({ done, total });
      });
      if (result.uploaded.length > 0) {
        onUploaded(result.uploaded);
      }
      if (result.errors.length > 0) {
        onError?.(result.errors.join(' '));
      }
    } finally {
      setUploading(false);
      setProgress(null);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!uploading) setDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    void processFiles(event.dataTransfer.files);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => !uploading && inputRef.current?.click()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !uploading) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed px-4 py-5 text-center transition-colors sm:flex-row sm:justify-between sm:text-left ${
        dragging
          ? 'border-brand bg-brand/15'
          : uploading
            ? 'cursor-wait border-brand/60 bg-brand/10'
            : 'border-white/20 bg-black/45 hover:border-brand/70 hover:bg-brand/[0.06]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT_ATTR}
        multiple={multiple}
        onChange={(e) => void processFiles(e.target.files)}
        className="hidden"
      />
      <div className="flex flex-col items-center gap-2.5 sm:flex-row">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-brand/40 bg-brand/10 text-brand">
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <UploadCloud className="h-5 w-5" />}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white">
            {uploading
              ? progress && progress.total > 1
                ? `Uploading ${Math.min(progress.done + 1, progress.total)} of ${progress.total} to Supabase Storage...`
                : 'Uploading image to Supabase Storage...'
              : title}
          </p>
          <p className="mt-0.5 text-[11px] text-white/45">{hint}</p>
        </div>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1.5 bg-brand px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-black transition-colors group-hover:bg-white">
        <Upload className="h-3.5 w-3.5" />
        {uploading ? 'Please wait' : multiple ? 'Choose Files' : 'Choose File'}
      </span>
    </div>
  );
}
