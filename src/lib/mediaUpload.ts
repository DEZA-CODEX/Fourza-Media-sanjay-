import { supabase } from './supabaseClient';

export const STORAGE_BUCKET = 'fourza-media';
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB (matches Supabase Storage bucket limit)

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
] as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_TYPES)[number];
export type MediaFolder = 'gallery' | 'hero' | 'services' | 'clients' | 'containers' | 'founders';

export type UploadedMediaFile = {
  url: string;
  alt: string;
  path: string;
  orientation: 'landscape' | 'portrait';
};

export type BatchUploadResult = {
  uploaded: UploadedMediaFile[];
  errors: string[];
};

export const IMAGE_ACCEPT_ATTR =
  'image/jpeg,image/png,image/webp,image/avif,image/gif,.jpg,.jpeg,.png,.webp,.avif,.gif';

const EXT_TO_MIME: Record<string, AllowedImageMime> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
};

const MIME_TO_EXT: Record<AllowedImageMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

function resolveImageMime(file: File): AllowedImageMime | null {
  const normalizedType = file.type.toLowerCase().trim();
  if (normalizedType === 'image/jpg') return 'image/jpeg';
  if ((ALLOWED_IMAGE_TYPES as readonly string[]).includes(normalizedType)) {
    return normalizedType as AllowedImageMime;
  }
  const ext = file.name.split('.').pop()?.toLowerCase().trim() ?? '';
  return EXT_TO_MIME[ext] ?? null;
}

function buildReadableAlt(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '');
  const cleaned = withoutExt.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Fourza Media visual';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function buildSafeSlug(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '');
  const slug = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'image';
}

function randomToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

function detectOrientation(file: File): Promise<'landscape' | 'portrait'> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof URL === 'undefined') {
      resolve('landscape');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const orientation = img.naturalHeight > img.naturalWidth ? 'portrait' : 'landscape';
      URL.revokeObjectURL(objectUrl);
      resolve(orientation);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve('landscape');
    };
    img.src = objectUrl;
  });
}

const FOLDER_MAX_EDGE: Record<MediaFolder, number> = {
  hero: 1920,
  gallery: 1440,
  services: 1440,
  containers: 1440,
  founders: 1400,
  clients: 480,
};

/**
 * Automatically resizes and compresses oversized uploads in the browser before sending
 * to Supabase Storage so 5-20MB camera originals become fast ~180-300KB WebP/PNG assets.
 */
async function prepareOptimizedUpload(
  file: File,
  mime: AllowedImageMime,
  folder: MediaFolder,
): Promise<{ blob: Blob; mime: AllowedImageMime; orientation: 'landscape' | 'portrait' }> {
  const orientation = await detectOrientation(file);
  if (typeof window === 'undefined' || typeof document === 'undefined' || mime === 'image/gif') {
    return { blob: file, mime, orientation };
  }

  const maxEdge = FOLDER_MAX_EDGE[folder] ?? 1600;
  const preserveTransparency = folder === 'founders' && mime === 'image/png';
  const targetMime: AllowedImageMime = preserveTransparency ? 'image/png' : 'image/webp';

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = objectUrl;
    });

    const w = img.naturalWidth || 1;
    const h = img.naturalHeight || 1;
    const longest = Math.max(w, h);

    // Keep already-compact optimized files untouched
    if (longest <= maxEdge && file.size <= 320 * 1024 && mime === targetMime) {
      return { blob: file, mime, orientation };
    }

    const scale = longest > maxEdge ? maxEdge / longest : 1;
    const nw = Math.max(1, Math.round(w * scale));
    const nh = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = nw;
    canvas.height = nh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: file, mime, orientation };

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, nw, nh);

    const compressed = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMime, targetMime === 'image/webp' ? 0.84 : undefined),
    );

    if (compressed && compressed.size > 0 && (compressed.size < file.size || longest > maxEdge)) {
      return { blob: compressed, mime: targetMime, orientation };
    }
    return { blob: file, mime, orientation };
  } catch {
    return { blob: file, mime, orientation };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadAdminImage(file: File, folder: MediaFolder): Promise<UploadedMediaFile> {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');
  }

  const mime = resolveImageMime(file);
  if (!mime) {
    throw new Error(`"${file.name}" is not a supported image format. Use JPG, PNG, WebP, AVIF, or GIF.`);
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`"${file.name}" is ${sizeMb} MB. Maximum file size is 20 MB.`);
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    throw new Error('Your admin session expired. Please sign in again before uploading images.');
  }

  const prepared = await prepareOptimizedUpload(file, mime, folder);
  const ext = MIME_TO_EXT[prepared.mime];
  const filePath = `${folder}/${Date.now()}-${randomToken()}-${buildSafeSlug(file.name)}.${ext}`;

  const uploadResult = await supabase.storage.from(STORAGE_BUCKET).upload(filePath, prepared.blob, {
    cacheControl: '31536000',
    upsert: false,
    contentType: prepared.mime,
  });

  if (uploadResult.error) {
    const msg = uploadResult.error.message || 'Upload failed.';
    if (/row-level security|not authorized|permission|403/i.test(msg)) {
      throw new Error('Upload denied by storage policy. Sign in with the authorized admin account.');
    }
    throw new Error(`Failed to upload "${file.name}": ${msg}`);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);

  return {
    url: publicUrl,
    alt: buildReadableAlt(file.name),
    path: filePath,
    orientation: prepared.orientation,
  };
}

export async function uploadAdminImages(
  files: FileList | File[],
  folder: MediaFolder,
  onProgress?: (completed: number, total: number) => void,
): Promise<BatchUploadResult> {
  const list = Array.from(files);
  const uploaded: UploadedMediaFile[] = [];
  const errors: string[] = [];

  if (list.length === 0) {
    return { uploaded, errors };
  }

  let completed = 0;
  onProgress?.(0, list.length);

  for (const file of list) {
    try {
      const result = await uploadAdminImage(file, folder);
      uploaded.push(result);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : `Failed to upload "${file.name}".`);
    } finally {
      completed += 1;
      onProgress?.(completed, list.length);
    }
  }

  return { uploaded, errors };
}
